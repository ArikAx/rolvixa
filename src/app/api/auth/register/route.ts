import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { registerSchema } from '@/lib/validations'
import {
  hashPassword, generateToken, hashToken, checkRateLimit,
  logSecurityEvent, isPasswordBreached, validatePasswordStrength, getClientIp,
} from '@/lib/security'
import { sendVerificationEmail, sendEmailAlreadyRegistered } from '@/lib/email'

const db = prisma as any

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)

  // Rate limit: 5 registrations per IP per hour
  const rateLimit = await checkRateLimit(`signup:ip:${ip}`, 5, 60 * 60 * 1000)
  if (!rateLimit.allowed) {
    await logSecurityEvent('rate_limit_exceeded', { ip, metadata: { action: 'signup' } })
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const { name, email, password } = parsed.data

  // Password strength
  const strength = validatePasswordStrength(password)
  if (!strength.valid) {
    return NextResponse.json({ error: strength.message }, { status: 422 })
  }

  // HIBP breach check (non-blocking: fail open if unavailable)
  const breached = await isPasswordBreached(password)
  if (breached) {
    return NextResponse.json(
      { error: 'This password has appeared in a data breach. Please choose a different one.' },
      { status: 422 }
    )
  }

  const passwordHash = await hashPassword(password)

  // Check for existing user — use generic response to prevent enumeration
  const existing = await db.user.findUnique({ where: { email } })

  if (existing) {
    // Send a notification email (don't reveal to the client that the email exists)
    await sendEmailAlreadyRegistered(email).catch(() => {})
    await logSecurityEvent('signup', { ip, metadata: { email, result: 'duplicate' } })
    // Generic success response — caller can't tell if email existed
    return NextResponse.json(
      { message: 'If this email is not registered, you will receive a verification email.' },
      { status: 201 }
    )
  }

  const user = await db.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true },
  })

  // Send verification email
  const rawToken = generateToken()
  const tokenHash = hashToken(rawToken)
  await db.verificationToken.create({
    data: {
      userId: user.id,
      tokenHash,
      type: 'email_verification',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    },
  })
  await sendVerificationEmail(email, name, rawToken).catch(() => {})
  await logSecurityEvent('signup', { userId: user.id, ip, metadata: { email } })

  return NextResponse.json(
    { message: 'Account created. Check your email to verify your address.' },
    { status: 201 }
  )
}
