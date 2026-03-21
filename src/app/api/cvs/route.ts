import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { createCVSchema } from '@/lib/validations'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const cvs = await db.cVVersion.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(cvs)
  } catch (error) {
    console.error('GET /api/cvs error:', error)
    return NextResponse.json({ error: 'Failed to fetch CVs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const parsed = createCVSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const cv = await db.cVVersion.create({
      data: { ...parsed.data, userId: session.user.id },
    })
    return NextResponse.json(cv, { status: 201 })
  } catch (error) {
    console.error('POST /api/cvs error:', error)
    return NextResponse.json({ error: 'Failed to create CV' }, { status: 500 })
  }
}
