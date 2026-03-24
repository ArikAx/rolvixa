import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Reminder } from '@/types'
import RemindersPageClient from './RemindersPageClient'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export default async function RemindersPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const reminders = await db.reminder.findMany({
    where: { application: { userId: session.user.id } },
    include: { application: { select: { companyName: true, jobTitle: true } } },
    orderBy: { dueDate: 'asc' },
  })

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <RemindersPageClient
      initialReminders={reminders as unknown as (Reminder & { application: { companyName: string; jobTitle: string } })[]}
      userName={userName}
    />
  )
}
