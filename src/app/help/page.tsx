import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import AppShell from '@/components/AppShell'
import HelpClient from './HelpClient'

export const dynamic = 'force-dynamic'

export default async function HelpPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  const userEmail = session.user.email ?? ''

  return (
    <AppShell userName={userName}>
      <HelpClient userEmail={userEmail} />
    </AppShell>
  )
}
