import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import SecuritySettingsClient from './SecuritySettingsClient'
import { prisma } from '@/lib/prisma'

const db = prisma as any
export const dynamic = 'force-dynamic'

export default async function SecurityPage() {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const mfaConfig = await db.mfaConfig.findUnique({
    where: { userId: session.user.id },
    select: { enabled: true },
  })

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Security settings</h1>
      <SecuritySettingsClient
        mfaEnabled={mfaConfig?.enabled ?? false}
        emailVerified={session.user.emailVerified != null}
      />
    </div>
  )
}
