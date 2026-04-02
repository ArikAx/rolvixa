import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendReminderEmail, sendReminderDigestEmail } from '@/lib/email'
import { classifyUrgency } from '@/lib/notificationHelpers'

const db = prisma as any

export const dynamic = 'force-dynamic'

type ReminderEmailMode = 'INDIVIDUAL' | 'DIGEST' | 'DIGEST_AND_URGENT' | 'NONE'

type ReminderRow = {
  id: string
  title: string
  type: string
  dueAt: Date
  notes: string | null
  application: { companyName: string; jobTitle: string } | null
  user: { email: string; name: string | null; reminderEmailMode: string }
}

async function markSent(id: string, now: Date) {
  await db.reminder.update({ where: { id }, data: { notificationSentAt: now } })
}

async function markManySent(ids: string[], now: Date) {
  await db.reminder.updateMany({ where: { id: { in: ids } }, data: { notificationSentAt: now } })
}

async function logNotification(reminderId: string, channel: string, status: string, detail?: string) {
  try {
    await db.notificationLog.create({ data: { reminderId, channel, status, detail } })
  } catch { /* reminder may have been deleted */ }
}

async function sendIndividual(r: ReminderRow, now: Date): Promise<void> {
  try {
    await sendReminderEmail({
      to:          r.user.email,
      name:        r.user.name,
      id:          r.id,
      title:       r.title,
      type:        r.type,
      dueAt:       r.dueAt,
      notes:       r.notes,
      application: r.application,
    })
    await markSent(r.id, now)
    await logNotification(r.id, 'email', 'sent')
  } catch (err) {
    await logNotification(r.id, 'email', 'failed', String(err))
    throw err
  }
}

async function sendDigest(reminders: ReminderRow[], now: Date): Promise<void> {
  const user = reminders[0].user
  try {
    await sendReminderDigestEmail({
      to:        user.email,
      name:      user.name,
      reminders: reminders.map(r => ({
        id:          r.id,
        title:       r.title,
        type:        r.type,
        dueAt:       r.dueAt,
        notes:       r.notes,
        application: r.application,
      })),
    })
    await markManySent(reminders.map(r => r.id), now)
    for (const r of reminders) await logNotification(r.id, 'email_digest', 'sent')
  } catch (err) {
    for (const r of reminders) await logNotification(r.id, 'email_digest', 'failed', String(err))
    throw err
  }
}

async function processUser(reminders: ReminderRow[], now: Date): Promise<number> {
  const mode = reminders[0].user.reminderEmailMode as ReminderEmailMode
  if (mode === 'NONE') return 0

  if (mode === 'INDIVIDUAL') {
    for (const r of reminders) await sendIndividual(r, now)
    return reminders.length
  }

  if (mode === 'DIGEST') {
    await sendDigest(reminders, now)
    return 1
  }

  // DIGEST_AND_URGENT (default): urgent types get individual emails, rest get digest
  const urgent = reminders.filter(r => classifyUrgency(r.type, r.dueAt) === 'urgent')
  const rest   = reminders.filter(r => classifyUrgency(r.type, r.dueAt) !== 'urgent')
  let count = 0

  for (const r of urgent) { await sendIndividual(r, now); count++ }
  if (rest.length > 0) { await sendDigest(rest, now); count++ }

  return count
}


export async function GET(req: NextRequest) {
 
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && req.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  const endOfToday = new Date(now)
  endOfToday.setUTCHours(23, 59, 59, 999)

  // All pending reminders due today or earlier
  const candidates: ReminderRow[] = await db.reminder.findMany({
    where: {
      completed:          false,
      notificationSentAt: null,
      notificationMethod: { not: 'NONE' },
      dueAt:              { lte: endOfToday },
      user:               { reminderEmailMode: { not: 'NONE' } },
    },
    include: {
      user:        { select: { email: true, name: true, reminderEmailMode: true } },
      application: { select: { companyName: true, jobTitle: true } },
    },
  })

  // Group by userId
  const byUser = new Map<string, ReminderRow[]>()
  for (const r of candidates) {
    const arr = byUser.get(r.user.email) ?? []
    arr.push(r)
    byUser.set(r.user.email, arr)
  }

  let sent = 0
  let failed = 0

  for (const [, reminders] of byUser) {
    try {
      sent += await processUser(reminders, now)
    } catch (err) {
      console.error(`[cron] Failed for user ${reminders[0].user.email}:`, err)
      failed++
    }
  }

  console.log(`[cron/send-reminders] sent=${sent} failed=${failed} users=${byUser.size} candidates=${candidates.length}`)
  return NextResponse.json({ sent, failed, candidates: candidates.length })
}
