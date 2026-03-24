import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Application } from '@/types'
import AnalyticsPageClient from './AnalyticsPageClient'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export default async function AnalyticsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const applications = await db.application.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <AnalyticsPageClient
      applications={applications as unknown as Application[]}
      userName={userName}
    />
  )
}
