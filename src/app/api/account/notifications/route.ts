import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'

const db = prisma as any

const patchSchema = z.object({
  reminderEmailMode:  z.enum(['INDIVIDUAL', 'DIGEST', 'DIGEST_AND_URGENT', 'NONE']).optional(),
  browserNotifEnabled: z.boolean().optional(),
})

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { reminderEmailMode: true, browserNotifEnabled: true },
  })

  return NextResponse.json(user)
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })

  const data: Record<string, unknown> = {}
  if (parsed.data.reminderEmailMode !== undefined) data.reminderEmailMode = parsed.data.reminderEmailMode
  if (parsed.data.browserNotifEnabled !== undefined) data.browserNotifEnabled = parsed.data.browserNotifEnabled

  if (Object.keys(data).length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })

  await db.user.update({ where: { id: session.user.id }, data })

  return NextResponse.json({ success: true })
}
