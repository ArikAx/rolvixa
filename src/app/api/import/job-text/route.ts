import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { jobTextImportSchema } from '@/lib/validations'
import { importFromJobText } from '@/lib/imports/job-import'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const parsed = jobTextImportSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const { rawText, url } = parsed.data
  const result = importFromJobText(rawText, url)

  // Persist import record
  try {
    await db.smartImport.create({
      data: {
        userId: session.user.id,
        type: 'JOB_LINK',
        sourceUrl: url ?? null,
        sourceType: result.sourceType,
        status: result.success ? (result.warnings.length ? 'PARTIAL' : 'SUCCEEDED') : 'FAILED',
        extractedData: result.data as object,
        rawText,
        warnings: result.warnings as object,
        errorMessage: result.error ?? null,
      },
    })
  } catch (err) {
    console.error('Failed to persist SmartImport record:', err)
  }

  return NextResponse.json(result)
}
