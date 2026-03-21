import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { encryptSecret, generateRecoveryCodes, hashRecoveryCode, logSecurityEvent, getClientIp } from '@/lib/security'
import { generateSecret, generateURI, verifySync } from 'otplib'
import QRCode from 'qrcode'

const db = prisma as any

// GET: generate a new TOTP secret (not saved yet — user must verify first)
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const secret = generateSecret()
  const otpauthUrl = generateURI({ secret, issuer: 'Job Tracker', label: session.user.email ?? session.user.id })
  const qrCode = await QRCode.toDataURL(otpauthUrl)

  return NextResponse.json({ secret, qrCode })
}

// POST: verify the initial TOTP code, then enable MFA
export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { secret, code } = body as { secret: string; code: string }

  if (!secret || !code) {
    return NextResponse.json({ error: 'Secret and code are required' }, { status: 400 })
  }

  const result = verifySync({ token: code, secret })
  const valid = result?.valid ?? false
  if (!valid) {
    return NextResponse.json({ error: 'Invalid verification code' }, { status: 400 })
  }

  const recoveryCodes = generateRecoveryCodes()
  const hashedCodes = recoveryCodes.map(hashRecoveryCode)
  const encryptedSecret = encryptSecret(secret)

  await db.mfaConfig.upsert({
    where: { userId: session.user.id },
    create: {
      userId: session.user.id,
      totpSecret: encryptedSecret,
      enabled: true,
      recoveryCodes: hashedCodes,
    },
    update: {
      totpSecret: encryptedSecret,
      enabled: true,
      recoveryCodes: hashedCodes,
    },
  })

  await logSecurityEvent('mfa_enabled', { userId: session.user.id, ip })

  return NextResponse.json({ recoveryCodes })
}
