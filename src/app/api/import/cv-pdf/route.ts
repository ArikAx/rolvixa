import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { cvPdfImportSchema } from '@/lib/validations'
import { importCVFromUrl } from '@/lib/imports/cv-import'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

function importStatusFor(success: boolean, warningCount: number): string {
  if (!success) return 'FAILED'
  if (warningCount > 0) return 'PARTIAL'
  return 'SUCCEEDED'
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const parsed = cvPdfImportSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN
  if (!blobToken) {
    return NextResponse.json({ error: 'Blob storage not configured' }, { status: 500 })
  }

  const { fileUrl } = parsed.data
  const result = await importCVFromUrl(fileUrl, blobToken)

  // Persist import record
  try {
    await db.smartImport.create({
      data: {
        userId: session.user.id,
        type: 'CV_PDF',
        sourceUrl: fileUrl,
        status: importStatusFor(result.success, result.warnings.length),
        extractedData: result.data as object,
        rawText: result.rawText ?? null,
        warnings: result.warnings as object,
        errorMessage: result.error ?? null,
      },
    })
  } catch (err) {
    console.error('Failed to persist SmartImport record:', err)
  }

  // Hard failure (fetch error etc.) — still return 422
  if (!result.success && result.error) {
    return NextResponse.json(
      { error: result.error, warnings: result.warnings },
      { status: 422 }
    )
  }

  return NextResponse.json(result)
}
