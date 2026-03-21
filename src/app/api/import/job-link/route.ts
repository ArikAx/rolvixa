import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { jobLinkImportSchema } from '@/lib/validations'
import { importFromJobLink } from '@/lib/imports/job-import'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const parsed = jobLinkImportSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: parsed.error.issues },
      { status: 422 }
    )
  }

  const { url } = parsed.data

  // Run the import
  const result = await importFromJobLink(url)

  // Persist import record for tracking/debugging
  try {
    await db.smartImport.create({
      data: {
        userId: session.user.id,
        type: 'JOB_LINK',
        sourceUrl: url,
        sourceType: result.sourceType,
        status: result.success ? (result.warnings.length ? 'PARTIAL' : 'SUCCEEDED') : 'FAILED',
        extractedData: result.data as object,
        rawText: result.rawText ?? null,
        warnings: result.warnings as object,
        errorMessage: result.error ?? null,
      },
    })
  } catch (err) {
    console.error('Failed to persist SmartImport record:', err)
    // Non-fatal — return the result anyway
  }

  if (!result.success && result.mode !== 'manual_assist') {
    return NextResponse.json(
      { error: result.error ?? 'Import failed' },
      { status: 422 }
    )
  }

  return NextResponse.json(result)
}
