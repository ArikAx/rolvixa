import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { createReminderSchema } from '@/lib/validations'

const db = prisma as any

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const applicationId = request.nextUrl.searchParams.get('applicationId')

  const where: Record<string, unknown> = { userId: session.user.id }
  if (applicationId) where.applicationId = applicationId

  try {
    const reminders = await db.reminder.findMany({
      where,
      include: { application: { select: { companyName: true, jobTitle: true } } },
      orderBy: { dueAt: 'asc' },
    })
    return NextResponse.json(reminders)
  } catch (error) {
    console.error('GET /api/reminders error:', error)
    return NextResponse.json({ error: 'Failed to fetch reminders' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = createReminderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 422 })
  }

  const { applicationId, dueAt, notes, completed, remindBeforeMinutes, ...rest } = parsed.data

  // If applicationId provided, verify it belongs to this user
  if (applicationId) {
    const app = await db.application.findFirst({ where: { id: applicationId, userId: session.user.id } })
    if (!app) return NextResponse.json({ error: 'Application not found' }, { status: 404 })
  }

  try {
    const reminder = await db.reminder.create({
      data: {
        ...rest,
        userId: session.user.id,
        applicationId: applicationId ?? null,
        dueAt: new Date(dueAt),
        notes: notes ?? null,
        remindBeforeMinutes: remindBeforeMinutes ?? null,
        completed: completed ?? false,
      },
      include: { application: { select: { companyName: true, jobTitle: true } } },
    })
    return NextResponse.json(reminder, { status: 201 })
  } catch (error) {
    console.error('POST /api/reminders error:', error)
    return NextResponse.json({ error: 'Failed to create reminder' }, { status: 500 })
  }
}
