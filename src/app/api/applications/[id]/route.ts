import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { updateApplicationSchema } from '@/lib/validations'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const application = await prisma.application.findUnique({
      where: { id },
      include: { cv: true },
    })
    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }
    return NextResponse.json(application)
  } catch (error) {
    console.error('GET /api/applications/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch application' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    const body = await request.json()
    const parsed = updateApplicationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const { cvId, applicationDate, ...rest } = parsed.data
    const updateData: Record<string, unknown> = { ...rest }

    if (cvId !== undefined) updateData.cvId = cvId ?? null
    if (applicationDate !== undefined) {
      updateData.applicationDate = applicationDate
        ? new Date(applicationDate)
        : null
    }

    const application = await prisma.application.update({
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
    return NextResponse.json(
      { error: 'Failed to update application' },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    await prisma.application.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    }
    console.error('DELETE /api/applications/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to delete application' },
      { status: 500 }
    )
  }
}
