import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashToken, logSecurityEvent, getClientIp } from '@/lib/security'

const db = prisma as any

export async function GET(request: NextRequest) {
  const ip = getClientIp(request)
  const token = request.nextUrl.searchParams.get('token')

  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 })
  }

  const tokenHash = hashToken(token)
  const record = await db.verificationToken.findUnique({ where: { tokenHash } })

  if (!record || record.type !== 'email_verification' || record.usedAt || record.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Invalid or expired verification link.' }, { status: 400 })
  }

  await db.$transaction([
    db.user.update({
      where: { id: record.userId },
      data: { emailVerified: new Date() },
    }),
    db.verificationToken.update({
      where: { tokenHash },
      data: { usedAt: new Date() },
    }),
  ])

  await logSecurityEvent('email_verified', { userId: record.userId, ip })

  return NextResponse.json({ message: 'Email verified successfully.' })
}
