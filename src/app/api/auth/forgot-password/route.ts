import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { forgotPasswordSchema } from '@/lib/validations'
import { generateToken, hashToken, checkRateLimit, logSecurityEvent, getClientIp } from '@/lib/security'
import { sendPasswordResetEmail } from '@/lib/email'

const db = prisma as any

const GENERIC_RESPONSE = NextResponse.json(
  { message: 'If an account exists with that email, a reset link has been sent.' },
  { status: 200 }
)

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)

  const rateLimit = await checkRateLimit(`forgot:ip:${ip}`, 5, 60 * 60 * 1000)
  if (!rateLimit.allowed) {
    // Return generic response even on rate limit to avoid enumeration
    return GENERIC_RESPONSE
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = forgotPasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 422 })
  }

  const { email } = parsed.data

  // Per-email rate limit: 3 reset requests per hour
  const emailLimit = await checkRateLimit(`forgot:email:${email}`, 3, 60 * 60 * 1000)
  if (!emailLimit.allowed) {
    return GENERIC_RESPONSE
  }

  const user = await db.user.findUnique({ where: { email } })

  if (user) {
    // Invalidate any existing reset tokens for this user
    await db.verificationToken.updateMany({
      where: { userId: user.id, type: 'password_reset', usedAt: null },
      data: { usedAt: new Date() },
    })

    const rawToken = generateToken()
    const tokenHash = hashToken(rawToken)

    await db.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        type: 'password_reset',
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    })

    await sendPasswordResetEmail(email, rawToken).catch(() => {})
    await logSecurityEvent('password_reset_requested', {
      userId: user.id,
      ip,
      metadata: { email },
    })
  }

  // Always return the same response
  return GENERIC_RESPONSE
}
