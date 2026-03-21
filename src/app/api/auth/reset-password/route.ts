import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { resetPasswordSchema } from '@/lib/validations'
import {
  hashPassword, hashToken, checkRateLimit, logSecurityEvent,
  isPasswordBreached, validatePasswordStrength, getClientIp,
} from '@/lib/security'

const db = prisma as any

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)

  const rateLimit = await checkRateLimit(`reset:ip:${ip}`, 10, 15 * 60 * 1000)
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 })
  }

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = resetPasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const { token, password } = parsed.data

  const strength = validatePasswordStrength(password)
  if (!strength.valid) {
    return NextResponse.json({ error: strength.message }, { status: 422 })
  }

  const breached = await isPasswordBreached(password)
  if (breached) {
    return NextResponse.json(
      { error: 'This password has appeared in a data breach. Please choose a different one.' },
      { status: 422 }
    )
  }

  const tokenHash = hashToken(token)
  const record = await db.verificationToken.findUnique({ where: { tokenHash } })

  if (!record || record.type !== 'password_reset' || record.usedAt || record.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Invalid or expired reset link.' }, { status: 400 })
  }

  const passwordHash = await hashPassword(password)

  await db.$transaction([
    db.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    db.verificationToken.update({
      where: { tokenHash },
      data: { usedAt: new Date() },
    }),
  ])

  await logSecurityEvent('password_reset_completed', {
    userId: record.userId,
    ip,
  })

  return NextResponse.json({ message: 'Password updated. You can now sign in.' })
}
