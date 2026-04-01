import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendReminderEmail } from '@/lib/email'

const db = prisma as any

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  // Verify Vercel cron secret (set automatically by Vercel, or manually in dev)
  const authHeader = req.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  // Look up to 24 h ahead so we catch all remindBeforeMinutes offsets
  const lookahead = new Date(now.getTime() + 24 * 60 * 60 * 1000)

  const candidates = await db.reminder.findMany({
    where: {
      completed: false,
      notificationSentAt: null,
      notificationMethod: { not: 'NONE' },
      dueAt: { lte: lookahead },
      user: { reminderEmailEnabled: true },
    },
    include: {
      user:        { select: { email: true, name: true } },
      application: { select: { companyName: true, jobTitle: true } },
    },
  })

  // Only send when trigger time (dueAt − remindBeforeMinutes) has passed
  const toSend = (candidates as any[]).filter(r => {
    const offsetMs = (r.remindBeforeMinutes ?? 0) * 60 * 1000
    return new Date(r.dueAt.getTime() - offsetMs) <= now
  })

  let sent = 0
  let failed = 0

  for (const reminder of toSend) {
    try {
      await sendReminderEmail({
        to:          reminder.user.email,
        name:        reminder.user.name,
        title:       reminder.title,
        type:        reminder.type,
        dueAt:       reminder.dueAt,
        notes:       reminder.notes,
        application: reminder.application,
      })

      await db.reminder.update({
        where: { id: reminder.id },
        data:  { notificationSentAt: now },
      })

      sent++
    } catch (err) {
      console.error(`[cron] Failed to send reminder ${reminder.id}:`, err)
      failed++
    }
  }

  console.log(`[cron/send-reminders] sent=${sent} failed=${failed} candidates=${candidates.length}`)
  return NextResponse.json({ sent, failed, candidates: candidates.length })
}
