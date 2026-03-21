import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Application, CVVersion, DashboardStats, Reminder } from '@/types'
import DashboardClient from '@/components/DashboardClient'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

async function getData(userId: string) {
  const [applications, cvs, total, interviews, offers, rejected, reminders] = await Promise.all([
    db.application.findMany({
      where: { userId },
      include: { cv: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.cVVersion.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    }),
    db.application.count({ where: { userId } }),
    db.application.count({ where: { userId, status: 'INTERVIEW' } }),
    db.application.count({ where: { userId, status: 'OFFER' } }),
    db.application.count({ where: { userId, status: 'REJECTED' } }),
    db.reminder.findMany({
      where: { application: { userId } },
      orderBy: { dueDate: 'asc' },
    }),
  ])

  return {
    applications: applications as unknown as Application[],
    cvs: cvs as unknown as CVVersion[],
    stats: { total, interviews, offers, rejected } satisfies DashboardStats,
    reminders: reminders as unknown as Reminder[],
  }
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { applications, cvs, stats, reminders } = await getData(session.user.id)
  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <DashboardClient
      initialApplications={applications}
      initialCVs={cvs}
      stats={stats}
      reminders={reminders}
      userName={userName}
    />
  )
}
