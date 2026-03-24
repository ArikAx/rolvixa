import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

/** Validate key by making a cheap test call across available models */
async function validateGeminiKey(key: string): Promise<{ valid: boolean; error?: string }> {
  const MODELS = ['gemini-1.5-flash', 'gemini-1.5-flash-8b']
  const body = JSON.stringify({ contents: [{ parts: [{ text: 'Hi' }] }] })
  try {
    for (const model of MODELS) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
      )
      if (res.status === 401 || res.status === 403) return { valid: false, error: 'Invalid API key. Please check and try again.' }
      if (res.status === 200 || res.status === 400 || res.status === 429) return { valid: true }
    }
    return { valid: false, error: 'Could not verify key with any available model.' }
  } catch {
    return { valid: false, error: 'Could not reach Google AI. Check your connection.' }
  }
}

/** POST — save a new Gemini API key */
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { apiKey } = await req.json()
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.startsWith('AIza')) {
    return NextResponse.json({ error: 'Invalid key format. Gemini keys start with "AIza".' }, { status: 400 })
  }

  const { valid, error } = await validateGeminiKey(apiKey.trim())
  if (!valid) return NextResponse.json({ error }, { status: 400 })

  await db.user.update({
    where: { id: session.user.id },
    data: { geminiApiKey: apiKey.trim() },
  })

  return NextResponse.json({ ok: true })
}

/** DELETE — remove the Gemini API key */
export async function DELETE() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await db.user.update({
    where: { id: session.user.id },
    data: { geminiApiKey: null },
  })

  return NextResponse.json({ ok: true })
}
