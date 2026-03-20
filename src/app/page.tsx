import { prisma } from '@/lib/prisma'
import { Application, CVVersion, DashboardStats } from '@/types'
import DashboardClient from '@/components/DashboardClient'

export const dynamic = 'force-dynamic'

async function getData() {
  const [applications, cvs, total, interviews, offers, rejected] =
    await Promise.all([
      prisma.application.findMany({
        include: { cv: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.cVVersion.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.application.count(),
      prisma.application.count({ where: { status: 'INTERVIEW' } }),
      prisma.application.count({ where: { status: 'OFFER' } }),
      prisma.application.count({ where: { status: 'REJECTED' } }),
    ])

  return {
    applications: applications as unknown as Application[],
    cvs: cvs as unknown as CVVersion[],
    stats: { total, interviews, offers, rejected } satisfies DashboardStats,
  }
}

export default async function HomePage() {
  const { applications, cvs, stats } = await getData()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Job Application Tracker
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track your applications, CV versions, and interview progress.
        </p>
      </header>

      <div className="space-y-6">
        <DashboardClient
          initialApplications={applications}
          initialCVs={cvs}
          stats={stats}
        />
      </div>
    </div>
  )
}
