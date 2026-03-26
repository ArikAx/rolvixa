import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  generateToken, hashToken, checkRateLimit,
  logSecurityEvent, getClientIp,
} from '@/lib/security'
import { sendVerificationEmail } from '@/lib/email'

const db = prisma as any

const GENERIC = { message: "If that account exists, we sent a new verification email." }

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)

  // Rate limit: 3 resends per IP per hour
  const rateLimit = await checkRateLimit(`resend-verification:ip:${ip}`, 3, 60 * 60 * 1000)
  if (!rateLimit.allowed) {
    await logSecurityEvent('rate_limit_exceeded', { ip, metadata: { action: 'resend_verification' } })
    // Still return generic — don't reveal rate limit to enumeration attempts
    return NextResponse.json(GENERIC)
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const email = typeof (body as any)?.email === 'string' ? (body as any).email.trim().toLowerCase() : null
  if (!email) {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 })
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, email: true, emailVerified: true } })

  // User doesn't exist or is already verified — do nothing, return generic
  if (!user || user.emailVerified) {
    await logSecurityEvent('resend_verification_noop', { ip, metadata: { email, reason: !user ? 'no_user' : 'already_verified' } })
    return NextResponse.json(GENERIC)
  }

  // Delete all existing unused verification tokens for this user
  await db.verificationToken.deleteMany({
    where: { userId: user.id, type: 'email_verification', usedAt: null },
  })

  // Generate fresh token — 30 min expiry
  const rawToken = generateToken()
  const tokenHash = hashToken(rawToken)
  await db.verificationToken.create({
    data: {
      userId: user.id,
      tokenHash,
      type: 'email_verification',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    },
  })

  await sendVerificationEmail(user.email, user.name, rawToken).catch(() => {})
  await logSecurityEvent('resend_verification_sent', { userId: user.id, ip, metadata: { email } })

  return NextResponse.json(GENERIC)
}
