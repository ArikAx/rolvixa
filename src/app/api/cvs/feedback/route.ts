import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { importCVFromUrl } from '@/lib/imports/cv-import'

const db = prisma as any

const PROMPT = (cvText: string) => `You are an expert CV/resume coach and recruiter with 15+ years of experience hiring across tech, finance, and creative industries.

Analyze the CV below and return ONLY a valid JSON object — no markdown, no explanation, just raw JSON.

Required structure:
{
  "score": <integer 1-10>,
  "summary": "<2-3 sentence overall assessment>",
  "strengths": ["<specific strength>", ...],
  "weaknesses": ["<specific weakness>", ...],
  "suggestions": ["<actionable improvement>", ...],
  "atsTips": ["<ATS/keyword optimization tip>", ...]
}

Rules:
- score: 1 = very poor, 10 = exceptional
- Each array: 3-5 items
- Be specific — mention actual content from the CV, not generic advice
- suggestions must be actionable (e.g. "Add quantified results to your Acme Corp role — mention % improvement or revenue impact")

CV:
---
${cvText}
---`

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { cvId } = await req.json()
  if (!cvId) return NextResponse.json({ error: 'cvId is required' }, { status: 400 })

  // Get user + their Gemini key
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { geminiApiKey: true },
  })

  if (!user?.geminiApiKey) {
    return NextResponse.json(
      { error: 'NO_KEY', message: 'Connect your free Gemini API key in Security Settings first.' },
      { status: 400 }
    )
  }

  // Fetch the CV
  const cv = await db.cVVersion.findFirst({
    where: { id: cvId, userId: session.user.id },
  })
  if (!cv) return NextResponse.json({ error: 'CV not found' }, { status: 404 })

  // Extract text from PDF
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN
  if (!blobToken) return NextResponse.json({ error: 'File storage not configured' }, { status: 503 })

  const imported = await importCVFromUrl(cv.fileUrl, blobToken)
  if (!imported.rawText) {
    return NextResponse.json(
      { error: 'Could not extract text from this PDF. Make sure it is a text-based (not scanned) PDF.' },
      { status: 422 }
    )
  }

  // Call Gemini — try models in order until one succeeds
  const MODELS = ['gemini-1.5-flash', 'gemini-1.5-flash-8b']
  const body = JSON.stringify({
    contents: [{ parts: [{ text: PROMPT(imported.rawText) }] }],
    generationConfig: { responseMimeType: 'application/json' },
  })

  let geminiRes: Response | null = null
  let lastError = ''

  for (const model of MODELS) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${user.geminiApiKey}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
    )
    if (res.ok) { geminiRes = res; break }
    const err = await res.json().catch(() => ({}))
    lastError = err.error?.message ?? `Gemini error (${res.status})`
    // Only retry on quota errors; stop immediately on auth errors
    if (res.status === 401 || res.status === 403) break
  }

  if (!geminiRes) {
    return NextResponse.json({ error: lastError }, { status: 502 })
  }

  const data = await geminiRes.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) return NextResponse.json({ error: 'Empty response from Gemini' }, { status: 502 })

  try {
    const feedback = JSON.parse(text)
    return NextResponse.json(feedback)
  } catch {
    return NextResponse.json({ error: 'Gemini returned malformed JSON. Try again.' }, { status: 502 })
  }
}
