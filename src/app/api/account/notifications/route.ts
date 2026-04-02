import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

const schema = z.object({
  reminderEmailMode: z.enum(['INDIVIDUAL', 'DIGEST', 'DIGEST_AND_URGENT', 'NONE']),
})

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

  await db.user.update({
    where: { id: session.user.id },
    data:  { reminderEmailMode: parsed.data.reminderEmailMode },
  })

  return NextResponse.json({ success: true })
}
