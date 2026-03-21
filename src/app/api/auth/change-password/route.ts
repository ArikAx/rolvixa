import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { changePasswordSchema } from '@/lib/validations'
import {
  hashPassword, verifyPassword, checkRateLimit, logSecurityEvent,
  isPasswordBreached, validatePasswordStrength, getClientIp,
} from '@/lib/security'

const db = prisma as any

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rateLimit = await checkRateLimit(`change-pw:${session.user.id}`, 5, 60 * 60 * 1000)
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 })
  }

  const body = await request.json()
  const parsed = changePasswordSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 422 })
  }

  const { currentPassword, newPassword } = parsed.data

  const user = await db.user.findUnique({ where: { id: session.user.id } })
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const currentValid = await verifyPassword(user.passwordHash, currentPassword)
  if (!currentValid) {
    await logSecurityEvent('password_change_failed', { userId: session.user.id, ip })
    return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 })
  }

  const strength = validatePasswordStrength(newPassword)
  if (!strength.valid) return NextResponse.json({ error: strength.message }, { status: 422 })

  const breached = await isPasswordBreached(newPassword)
  if (breached) {
    return NextResponse.json(
      { error: 'This password has appeared in a data breach. Choose a different one.' },
      { status: 422 }
    )
  }

  const passwordHash = await hashPassword(newPassword)
  await db.user.update({ where: { id: session.user.id }, data: { passwordHash } })
  await logSecurityEvent('password_changed', { userId: session.user.id, ip })

  return NextResponse.json({ message: 'Password changed successfully.' })
}
