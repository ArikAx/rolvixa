import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { updateReminderSchema } from '@/lib/validations'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  try {
    const existing = await db.reminder.findFirst({
      where: { id, application: { userId: session.user.id } },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = updateReminderSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const { dueDate, notes, ...rest } = parsed.data
    const updateData: Record<string, unknown> = { ...rest }

    if (dueDate !== undefined) updateData.dueDate = new Date(dueDate)
    if (notes !== undefined) updateData.notes = notes ?? null

    const reminder = await db.reminder.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(reminder)
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })
    }
    console.error('PATCH /api/reminders/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update reminder' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  try {
    const existing = await db.reminder.findFirst({
      where: { id, application: { userId: session.user.id } },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })
    }

    await db.reminder.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })
    }
    console.error('DELETE /api/reminders/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete reminder' }, { status: 500 })
  }
}
