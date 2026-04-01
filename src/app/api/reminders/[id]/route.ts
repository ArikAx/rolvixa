import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { updateReminderSchema } from '@/lib/validations'

const db = prisma as any

type Params = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const existing = await db.reminder.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })

  let body: unknown
  try { body = await request.json() } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const parsed = updateReminderSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', issues: parsed.error.issues }, { status: 422 })
  }

  const { dueAt, notes, remindBeforeMinutes, completed, ...rest } = parsed.data
  const updateData: Record<string, unknown> = { ...rest }

  if (dueAt !== undefined) updateData.dueAt = new Date(dueAt)
  if (notes !== undefined) updateData.notes = notes ?? null
  if (remindBeforeMinutes !== undefined) updateData.remindBeforeMinutes = remindBeforeMinutes ?? null
  if (completed !== undefined) {
    updateData.completed = completed
    updateData.completedAt = completed ? new Date() : null
  }

  try {
    const reminder = await db.reminder.update({
      where: { id },
      data: updateData,
      include: { application: { select: { companyName: true, jobTitle: true } } },
    })
    return NextResponse.json(reminder)
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })
    console.error('PATCH /api/reminders/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update reminder' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const existing = await db.reminder.findFirst({ where: { id, userId: session.user.id } })
  if (!existing) return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })

  try {
    await db.reminder.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') return NextResponse.json({ error: 'Reminder not found' }, { status: 404 })
    console.error('DELETE /api/reminders/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete reminder' }, { status: 500 })
  }
}
