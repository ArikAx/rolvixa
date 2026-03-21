import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { Application, Reminder } from '@/types'
import StatusBadge from '@/components/StatusBadge'
import ReminderList from '@/components/ReminderList'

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

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Back nav */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800 transition mb-6"
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
            clipRule="evenodd"
          />
        </svg>
        Back to Dashboard
      </Link>

      {/* Hero card */}
      <div className="card mb-6">
        <div className="card-body">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{app.jobTitle}</h1>
              <p className="mt-1 text-lg text-slate-600">{app.companyName}</p>
            </div>
            <StatusBadge status={app.status} size="md" />
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/>
              </svg>
              {app.workType}
            </span>
            {app.applicationDate && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/>
                </svg>
                Applied {formatDate(app.applicationDate)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* CV Version */}
        {app.cv && (
          <div className="card">
            <div className="card-header">
              <h2 className="section-title">CV Sent</h2>
            </div>
            <div className="card-body space-y-2">
              <p className="font-medium text-slate-900">{app.cv.name}</p>
              {app.cv.targetRole && (
                <p className="text-sm text-slate-500">{app.cv.targetRole}</p>
              )}
              <a
                href={`/api/download?url=${encodeURIComponent(app.cv.fileUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd"/>
                </svg>
                {app.cv.originalFileName}
              </a>
              <p className="text-xs text-slate-400">{formatBytes(app.cv.fileSize)}</p>
            </div>
          </div>
        )}

        {/* Contact */}
        {(app.contactName || app.contactEmail) && (
          <div className="card">
            <div className="card-header">
              <h2 className="section-title">Contact</h2>
            </div>
            <div className="card-body space-y-1.5">
              {app.contactName && (
                <p className="text-sm font-medium text-slate-900">{app.contactName}</p>
              )}
              {app.contactEmail && (
                <a
                  href={`mailto:${app.contactEmail}`}
                  className="text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
                >
                  {app.contactEmail}
                </a>
              )}
            </div>
          </div>
        )}

        {/* Job Link */}
        {app.jobLink && (
          <div className="card">
            <div className="card-header">
              <h2 className="section-title">Job Posting</h2>
            </div>
            <div className="card-body">
              <a
                href={app.jobLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 hover:underline break-all"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z"/>
                  <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z"/>
                </svg>
                Open job posting
              </a>
            </div>
          </div>
        )}

        {/* Timestamps */}
        <div className="card">
          <div className="card-header">
            <h2 className="section-title">Timeline</h2>
          </div>
          <div className="card-body space-y-2 text-sm text-slate-600">
            <div className="flex justify-between">
              <span className="text-slate-400">Added</span>
              <span>{formatDate(app.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Last updated</span>
              <span>{formatDate(app.updatedAt)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes */}
      {app.notes && (
        <div className="card mt-6">
          <div className="card-header">
            <h2 className="section-title">Notes</h2>
          </div>
          <div className="card-body">
            <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
              {app.notes}
            </p>
          </div>
        </div>
      )}

      {/* Reminders */}
      <div className="card mt-6">
        <div className="card-body">
          <ReminderList
            applicationId={app.id}
            initialReminders={reminders}
            onChanged={() => {}}
          />
        </div>
      </div>
    </div>
  )
}
