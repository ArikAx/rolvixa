import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { createReminderSchema } from '@/lib/validations'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const applicationId = request.nextUrl.searchParams.get('applicationId')

    const where: Record<string, unknown> = {
      application: { userId: session.user.id },
    }

    if (applicationId) {
      where.applicationId = applicationId
    }

    const reminders = await db.reminder.findMany({
      where,
      orderBy: { dueDate: 'asc' },
    })

    return NextResponse.json(reminders)
  } catch (error) {
    console.error('GET /api/reminders error:', error)
    return NextResponse.json({ error: 'Failed to fetch reminders' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const parsed = createReminderSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const { applicationId, dueDate, notes, completed, ...rest } = parsed.data

    const application = await db.application.findFirst({
      where: { id: applicationId, userId: session.user.id },
    })

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }

    const reminder = await db.reminder.create({
      data: {
        ...rest,
        applicationId,
        dueDate: new Date(dueDate),
        notes: notes ?? null,
        completed: completed ?? false,
      },
    })

    return NextResponse.json(reminder, { status: 201 })
  } catch (error) {
    console.error('POST /api/reminders error:', error)
    return NextResponse.json({ error: 'Failed to create reminder' }, { status: 500 })
  }
}
