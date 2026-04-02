import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json([], { status: 401 })

  const now = new Date()
  const lookahead = new Date(now.getTime() + 2 * 60 * 60 * 1000) // next 2 hours

  const reminders = await db.reminder.findMany({
    where: {
      userId: session.user.id,
      completed: false,
      browserNotifSentAt: null,
      dueAt: { lte: lookahead },
    },
    select: {
      id: true,
      title: true,
      type: true,
      dueAt: true,
      completed: true,
      remindBeforeMinutes: true,
      snoozedUntil: true,
      browserNotifSentAt: true,
      application: { select: { companyName: true } },
    },
    orderBy: { dueAt: 'asc' },
    take: 20,
  })

  return NextResponse.json(reminders)
}
