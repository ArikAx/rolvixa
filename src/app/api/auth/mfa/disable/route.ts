import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { verifyPassword, decryptSecret, logSecurityEvent, getClientIp } from '@/lib/security'
import { verifySync } from 'otplib'

const db = prisma as any

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { password, code } = await request.json() as { password?: string; code?: string }

  if (!password || !code) {
    return NextResponse.json({ error: 'Password and MFA code are required' }, { status: 400 })
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const passwordValid = await verifyPassword(user.passwordHash, password)
  if (!passwordValid) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 403 })
  }

  const mfaConfig = await db.mfaConfig.findUnique({ where: { userId: session.user.id } })
  if (!mfaConfig?.enabled) {
    return NextResponse.json({ error: 'MFA is not enabled' }, { status: 400 })
  }

  const secret = decryptSecret(mfaConfig.totpSecret)
  const result = verifySync({ token: code, secret })
  const codeValid = result?.valid ?? false
  if (!codeValid) {
    return NextResponse.json({ error: 'Invalid MFA code' }, { status: 400 })
  }

  await db.mfaConfig.update({
    where: { userId: session.user.id },
    data: { enabled: false, recoveryCodes: [] },
  })

  await logSecurityEvent('mfa_disabled', { userId: session.user.id, ip })
  return NextResponse.json({ message: 'MFA has been disabled.' })
}
