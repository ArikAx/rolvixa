import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { updateApplicationSchema } from '@/lib/validations'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  try {
    const application = await db.application.findFirst({
      where: { id, userId: session.user.id },
      include: { cv: true },
    })
    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }
    return NextResponse.json(application)
  } catch (error) {
    console.error('GET /api/applications/[id] error:', error)
    return NextResponse.json({ error: 'Failed to fetch application' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  try {
    const existing = await db.application.findFirst({
      where: { id, userId: session.user.id },
    })
    if (!existing) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = updateApplicationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const { cvId, applicationDate, location, ...rest } = parsed.data
    const updateData: Record<string, unknown> = { ...rest }

    if (cvId !== undefined) updateData.cvId = cvId ?? null
    if (applicationDate !== undefined) {
      updateData.applicationDate = applicationDate ? new Date(applicationDate) : null
    }
    if (location !== undefined) {
      updateData.location = location ?? null
      if (location === null) {
        updateData.latitude = null
        updateData.longitude = null
      }
    }

    const application = await db.application.update({
      where: { id },
      data: updateData,
      include: { cv: true },
    })

    return NextResponse.json(application)
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }
    console.error('PATCH /api/applications/[id] error:', error)
    return NextResponse.json({ error: 'Failed to update application' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  try {
    const existing = await db.application.findFirst({
      where: { id, userId: session.user.id },
    })
    if (!existing) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }

    await db.application.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }
    console.error('DELETE /api/applications/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete application' }, { status: 500 })
  }
}
