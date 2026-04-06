import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { put } from '@vercel/blob'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const MAX_THUMB_SIZE = 2 * 1024 * 1024 // 2 MB

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: 'File storage is not configured. Set BLOB_READ_WRITE_TOKEN in .env' },
      { status: 503 }
    )
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const kind = (formData.get('kind') as string | null) ?? 'pdf'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const isThumbnail = kind === 'thumbnail'

    if (isThumbnail) {
      if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
        return NextResponse.json({ error: 'Thumbnail must be PNG or JPEG' }, { status: 400 })
      }
      if (file.size > MAX_THUMB_SIZE) {
        return NextResponse.json({ error: 'Thumbnail must not exceed 2 MB' }, { status: 400 })
      }
    } else {
      if (file.type !== 'application/pdf') {
        return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
      }
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ error: 'File size must not exceed 10 MB' }, { status: 400 })
      }
    }

    const timestamp = Date.now()
    const safeName = file.name.replace(/[^a-z0-9.\-_]/gi, '_')
    const folder = isThumbnail ? 'cv-thumbnails' : 'cvs'
    const blobPath = `${folder}/${timestamp}-${safeName}`

    const blob = await put(blobPath, file, {
      access: 'private',
      contentType: file.type,
    })

    return NextResponse.json({
      fileUrl: blob.url,
      originalFileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }
}
