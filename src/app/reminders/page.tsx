import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Reminder } from '@/types'
import RemindersPageClient from './RemindersPageClient'

export const dynamic = 'force-dynamic'

const db = prisma as any

export default async function RemindersPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const [reminders, applications] = await Promise.all([
    db.reminder.findMany({
      where: { userId: session.user.id },
      include: { application: { select: { companyName: true, jobTitle: true } } },
      orderBy: { dueAt: 'asc' },
    }),
    db.application.findMany({
      where: { userId: session.user.id },
      select: { id: true, companyName: true, jobTitle: true },
      orderBy: { companyName: 'asc' },
    }),
  ])

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <RemindersPageClient
      initialReminders={reminders as unknown as (Reminder & { application: { companyName: string; jobTitle: string } | null })[]}
      applications={applications as { id: string; companyName: string; jobTitle: string }[]}
      userName={userName}
    />
  )
}
