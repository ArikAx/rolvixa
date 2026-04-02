import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import AppShell from '@/components/AppShell'
import SecuritySettingsClient from './SecuritySettingsClient'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any
export const dynamic = 'force-dynamic'

export default async function SecurityPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const [mfaConfig, user] = await Promise.all([
    db.mfaConfig.findUnique({
      where: { userId: session.user.id },
      select: { enabled: true },
    }),
    db.user.findUnique({
      where: { id: session.user.id },
      select: { reminderEmailMode: true },
    }),
  ])

  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <AppShell userName={userName}>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Security Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your account security</p>
        </div>
        <SecuritySettingsClient
          mfaEnabled={mfaConfig?.enabled ?? false}
          emailVerified={session.user.emailVerified != null}
          reminderEmailMode={user?.reminderEmailMode ?? 'DIGEST_AND_URGENT'}
        />
      </div>
    </AppShell>
  )
}
