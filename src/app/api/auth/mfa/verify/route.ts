import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { mfaVerifySchema } from '@/lib/validations'
import { decryptSecret, hashRecoveryCode, checkRateLimit, logSecurityEvent, getClientIp } from '@/lib/security'
import { verifySync } from 'otplib'

const db = prisma as any

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rateLimit = await checkRateLimit(`mfa:${session.user.id}`, 5, 5 * 60 * 1000)
  if (!rateLimit.allowed) {
    await logSecurityEvent('mfa_challenge_failure', { userId: session.user.id, ip, metadata: { reason: 'rate_limited' } })
    return NextResponse.json({ error: 'Too many attempts. Try again in 5 minutes.' }, { status: 429 })
  }

  const body = await request.json()
  const parsed = mfaVerifySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 422 })
  }

  const { code, isRecovery } = parsed.data

  const mfaConfig = await db.mfaConfig.findUnique({ where: { userId: session.user.id } })
  if (!mfaConfig || !mfaConfig.enabled) {
    return NextResponse.json({ error: 'MFA is not enabled' }, { status: 400 })
  }

  let valid = false

  if (isRecovery) {
    const codeHash = hashRecoveryCode(code)
    const idx = mfaConfig.recoveryCodes.indexOf(codeHash)
    if (idx !== -1) {
      valid = true
      // Remove used recovery code
      const updated = [...mfaConfig.recoveryCodes]
      updated.splice(idx, 1)
      await db.mfaConfig.update({
        where: { userId: session.user.id },
        data: { recoveryCodes: updated },
      })
    }
  } else {
    const secret = decryptSecret(mfaConfig.totpSecret)
    const result = verifySync({ token: code, secret })
    valid = result?.valid ?? false
  }

  if (!valid) {
    await logSecurityEvent('mfa_challenge_failure', { userId: session.user.id, ip })
    return NextResponse.json({ error: 'Invalid code' }, { status: 400 })
  }

  await logSecurityEvent('mfa_challenge_success', { userId: session.user.id, ip })
  return NextResponse.json({ verified: true })
}
