import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import NotificationHistoryClient from './NotificationHistoryClient'

const db = prisma as any

export const metadata = { title: 'Notification History – Rolvixa' }

export default async function NotificationHistoryPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { name: true },
  })

  return <NotificationHistoryClient userName={user?.name ?? session.user.email ?? ''} />
}
