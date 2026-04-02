import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const db = prisma as any

type Params = { params: Promise<{ id: string }> }

function calFmt(d: Date) {
  return d.toISOString().replaceAll(/[-:.]/g, '').slice(0, 15) + 'Z'
}

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params

  const reminder = await db.reminder.findUnique({
    where: { id },
    include: { application: { select: { companyName: true, jobTitle: true } } },
  })

  if (!reminder) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const start = new Date(reminder.dueAt)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const details = reminder.application
    ? `${reminder.application.companyName} — ${reminder.application.jobTitle}`
    : (reminder.notes ?? '')

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rolvixa//Reminders//EN',
    'BEGIN:VEVENT',
    `DTSTART:${calFmt(start)}`,
    `DTEND:${calFmt(end)}`,
    `SUMMARY:${reminder.title}`,
    'DESCRIPTION:' + details.replaceAll('\n', String.raw`\n`),
    `UID:${id}@rolvixa.app`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  return new NextResponse(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${reminder.title.replaceAll('"', '')}.ics"`,
    },
  })
}
