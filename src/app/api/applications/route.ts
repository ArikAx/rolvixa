import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { createApplicationSchema } from '@/lib/validations'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = request.nextUrl
    const search = searchParams.get('search') ?? ''
    const workType = searchParams.get('workType') ?? ''
    const status = searchParams.get('status') ?? ''
    const cvId = searchParams.get('cvId') ?? ''

    const where: Record<string, unknown> = { userId: session.user.id }

    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { jobTitle: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (workType) where.workType = workType
    if (status) where.status = status
    if (cvId === 'none') {
      where.cvId = null
    } else if (cvId) {
      where.cvId = cvId
    }

    const applications = await db.application.findMany({
      where,
      include: { cv: true },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(applications)
  } catch (error) {
    console.error('GET /api/applications error:', error)
    return NextResponse.json({ error: 'Failed to fetch applications' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const parsed = createApplicationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const { cvId, applicationDate, ...rest } = parsed.data

    const application = await db.application.create({
      data: {
        ...rest,
        cvId: cvId ?? null,
        applicationDate: applicationDate ? new Date(applicationDate) : null,
        userId: session.user.id,
      },
      include: { cv: true },
    })

    return NextResponse.json(application, { status: 201 })
  } catch (error) {
    console.error('POST /api/applications error:', error)
    return NextResponse.json({ error: 'Failed to create application' }, { status: 500 })
  }
}
