import { NextRequest, NextResponse } from 'next/server'
import { get } from '@vercel/blob'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

type Params = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const kind = req.nextUrl.searchParams.get('kind') // 'thumbnail' | null
  const download = req.nextUrl.searchParams.get('download') === '1'

  const cv = await db.cVVersion.findFirst({
    where: { id, userId: session.user.id },
  })
  if (!cv) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const targetUrl: string | null = kind === 'thumbnail' ? cv.thumbnailUrl : cv.fileUrl
  if (!targetUrl) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    const result = await get(targetUrl, { access: 'private' })
    if (!result?.stream) {
      return NextResponse.json({ error: 'Blob not found' }, { status: 404 })
    }

    const isThumb = kind === 'thumbnail'
    const contentType = isThumb ? 'image/png' : (cv.mimeType ?? 'application/pdf')
    const disposition = download
      ? `attachment; filename="${cv.originalFileName}"`
      : `inline; filename="${cv.originalFileName}"`

    return new NextResponse(result.stream as unknown as BodyInit, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': disposition,
        'Cache-Control': 'private, max-age=300',
      },
    })
  } catch (err) {
    console.error('CV file proxy error:', err)
    return NextResponse.json({ error: 'Failed to fetch file' }, { status: 500 })
  }
}
