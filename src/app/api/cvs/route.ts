import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createCVSchema } from '@/lib/validations'

export async function GET() {
  try {
    const cvs = await prisma.cVVersion.findMany({
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(cvs)
  } catch (error) {
    console.error('GET /api/cvs error:', error)
    return NextResponse.json({ error: 'Failed to fetch CVs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = createCVSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 422 }
      )
    }

    const cv = await prisma.cVVersion.create({ data: parsed.data })
    return NextResponse.json(cv, { status: 201 })
  } catch (error) {
    console.error('POST /api/cvs error:', error)
    return NextResponse.json({ error: 'Failed to create CV' }, { status: 500 })
  }
}
