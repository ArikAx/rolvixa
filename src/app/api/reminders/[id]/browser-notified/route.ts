import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

type Params = { params: Promise<{ id: string }> }

export async function POST(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const now = new Date()

  await db.reminder.updateMany({
    where: { id, userId: session.user.id, browserNotifSentAt: null },
    data: { browserNotifSentAt: now },
  })

  // Log to notification history
  try {
    await db.notificationLog.create({
      data: { reminderId: id, channel: 'browser', status: 'sent' },
    })
  } catch { /* reminder may have been deleted */ }

  return NextResponse.json({ ok: true })
}
