import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Application, CVVersion } from '@/types'
import ApplicationsPageClient from './ApplicationsPageClient'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export default async function ApplicationsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const [applications, cvs] = await Promise.all([
    db.application.findMany({
      where: { userId: session.user.id },
      include: { cv: true },
      orderBy: { createdAt: 'desc' },
    }),
    db.cVVersion.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <ApplicationsPageClient
      initialApplications={applications as unknown as Application[]}
      initialCVs={cvs as unknown as CVVersion[]}
      userName={userName}
    />
  )
}
