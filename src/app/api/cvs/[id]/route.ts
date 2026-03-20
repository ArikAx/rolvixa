import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type Params = { params: Promise<{ id: string }> }

export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params
  try {
    await prisma.cVVersion.delete({ where: { id } })
    return new NextResponse(null, { status: 204 })
  } catch (error: unknown) {
    const err = error as { code?: string }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'CV not found' }, { status: 404 })
    }
    console.error('DELETE /api/cvs/[id] error:', error)
    return NextResponse.json({ error: 'Failed to delete CV' }, { status: 500 })
  }
}
