import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Application, Reminder } from '@/types'
import StatusBadge from '@/components/StatusBadge'
import ReminderList from '@/components/ReminderList'
import AppShell from '@/components/AppShell'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

interface Props {
  params: Promise<{ id: string }>
}

function formatDate(dateStr: string | null | Date) {
  if (!dateStr) return null
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default async function ApplicationDetailPage({ params }: Props) {
  const session = await auth()
  if (!session?.user?.id) redirect('/login')

  const { id } = await params

  const raw = await db.application.findFirst({
    where: { id, userId: session.user.id },
    include: {
      cv: true,
      reminders: { orderBy: { dueDate: 'asc' } },
    },
  })

  if (!raw) notFound()

  const app = raw as unknown as Application
  const reminders = (raw.reminders ?? []) as unknown as Reminder[]
  const userName = session.user.name?.split(' ')[0] ?? 'there'

  return (
    <AppShell userName={userName}>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">

        {/* Back nav */}
        <Link
          href="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition mb-6"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Back to Applications
        </Link>

        {/* Hero card */}
        <div className="bg-card rounded-2xl border border-border shadow-card p-6 mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{app.jobTitle}</h1>
              <p className="mt-1 text-lg text-muted-foreground">{app.companyName}</p>
            </div>
            <StatusBadge status={app.status} size="md" />
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/>
              </svg>
              {app.workType}
            </span>
            {app.applicationDate && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                </svg>
                Applied {formatDate(app.applicationDate)}
              </span>
            )}
            {app.jobLink && (
              <a
                href={app.jobLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-sm text-primary hover:bg-primary/10 transition"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z"/>
                  <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z"/>
                </svg>
                View job posting
              </a>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* CV Version */}
          {app.cv && (
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">CV Sent</h2>
              <p className="font-medium text-foreground">{app.cv.name}</p>
              {app.cv.targetRole && <p className="text-sm text-muted-foreground mt-0.5">{app.cv.targetRole}</p>}
              <a
                href={`/api/download?url=${encodeURIComponent(app.cv.fileUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:opacity-80 hover:underline"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd"/>
                </svg>
                {app.cv.originalFileName}
              </a>
              <p className="text-xs text-muted-foreground/60 mt-1">{formatBytes(app.cv.fileSize)}</p>
            </div>
          )}

          {/* Contact */}
          {(app.contactName || app.contactEmail) && (
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Contact</h2>
              {app.contactName && <p className="text-sm font-medium text-foreground">{app.contactName}</p>}
              {app.contactEmail && (
                <a href={`mailto:${app.contactEmail}`} className="text-sm text-primary hover:opacity-80 hover:underline">
                  {app.contactEmail}
                </a>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="bg-card rounded-2xl border border-border shadow-card p-5">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Timeline</h2>
            <div className="space-y-2 text-sm text-foreground">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Added</span>
                <span>{formatDate(app.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last updated</span>
                <span>{formatDate(app.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Notes */}
        {app.notes && (
          <div className="bg-card rounded-2xl border border-border shadow-card p-5 mt-5">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Notes</h2>
            <p className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">{app.notes}</p>
          </div>
        )}

        {/* Reminders */}
        <div className="bg-card rounded-2xl border border-border shadow-card p-5 mt-5">
          <ReminderList applicationId={app.id} initialReminders={reminders} />
        </div>
      </div>
    </AppShell>
  )
}
