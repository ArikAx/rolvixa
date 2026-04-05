import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

type Params = { params: Promise<{ id: string }> }

const schema = z.object({
  minutes: z.number().int().min(1).max(1440),
})

export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

  const existing = await db.reminder.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const snoozedUntil = new Date(Date.now() + parsed.data.minutes * 60 * 1000)

  const updated = await db.reminder.update({
    where: { id },
    data: {
      snoozedUntil,
      // Reset notification flags so it re-fires after snooze
      browserNotifSentAt: null,
    },
    include: { application: { select: { companyName: true, jobTitle: true } } },
  })

  // Log
  await db.notificationLog.create({
    data: {
      reminderId: id,
      channel: 'browser',
      status: 'snoozed',
      detail: `Snoozed for ${parsed.data.minutes} minutes until ${snoozedUntil.toISOString()}`,
    },
  })

  return NextResponse.json(updated)
}
