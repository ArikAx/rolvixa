import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'))
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit') ?? '20')))
  const skip = (page - 1) * limit

  try {
    // Get reminder IDs for this user first, then query logs
    const userReminders = await db.reminder.findMany({
      where: { userId: session.user.id },
      select: { id: true },
    })
    const reminderIds = userReminders.map((r: { id: string }) => r.id)

    const where = { reminderId: { in: reminderIds } }

    const [logs, total] = await Promise.all([
      db.notificationLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          reminder: {
            select: {
              id: true,
              title: true,
              type: true,
              dueAt: true,
              application: { select: { companyName: true, jobTitle: true } },
            },
          },
        },
      }),
      db.notificationLog.count({ where }),
    ])

    return NextResponse.json({ logs, total, page, pages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('[notifications/history] Error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
