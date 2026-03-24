import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { CVVersion } from '@/types'
import CVsPageClient from './CVsPageClient'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export default async function CVsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const cvs = await db.cVVersion.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <CVsPageClient
      initialCVs={cvs as unknown as CVVersion[]}
      userName={userName}
    />
  )
}
