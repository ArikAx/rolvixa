'use client'

import Link from 'next/link'
import { Bell } from 'lucide-react'
import { Application, ApplicationStatus, STATUS_OPTIONS } from '@/types'
import StatusBadge from './StatusBadge'

interface ApplicationsTableProps {
  applications: Application[]
  onStatusChange: (id: string, status: ApplicationStatus) => void
  onEdit: (app: Application) => void
  onDelete: (app: Application) => void
  onSetReminder: (app: Application) => void
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function ApplicationsTable({
  applications,
  onStatusChange,
  onEdit,
  onDelete,
  onSetReminder,
}: ApplicationsTableProps) {
  if (applications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card py-16 text-center">
        <p className="text-2xl">📭</p>
        <p className="mt-3 text-base font-medium text-foreground">No applications yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Add your first application above to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left">
              <th className="px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs">Company</th>
              <th className="px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs">Job Title</th>
              <th className="hidden px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs sm:table-cell">Work Type</th>
              <th className="hidden px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs md:table-cell">CV</th>
              <th className="hidden px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs lg:table-cell">Date</th>
              <th className="px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs">Status</th>
              <th className="px-4 py-3 font-semibold text-muted-foreground uppercase tracking-wide text-xs text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {applications.map((app) => (
              <tr key={app.id} className="transition hover:bg-muted/20">
                <td className="px-4 py-3.5">
                  <Link
                    href={`/applications/${app.id}`}
                    className="font-semibold text-foreground hover:text-primary hover:underline transition"
                  >
                    {app.companyName}
                  </Link>
                </td>
                <td className="px-4 py-3.5 text-foreground">{app.jobTitle}</td>
                <td className="hidden px-4 py-3.5 text-muted-foreground sm:table-cell">{app.workType}</td>
                <td className="hidden px-4 py-3.5 md:table-cell">
                  {app.cv ? (
                    <span className="inline-flex items-center rounded-lg bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {app.cv.name}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/40">—</span>
                  )}
                </td>
                <td className="hidden px-4 py-3.5 text-muted-foreground lg:table-cell">
                  {formatDate(app.applicationDate)}
                </td>
                <td className="px-4 py-3.5">
                  <select
                    value={app.status}
                    onChange={(e) => onStatusChange(app.id, e.target.value as ApplicationStatus)}
                    className="cursor-pointer rounded-lg border-none bg-transparent p-0 text-xs font-medium focus:outline-none focus:ring-0"
                    aria-label="Change status"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none mt-0.5">
                    <StatusBadge status={app.status} />
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(app)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground border border-border transition"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetReminder(app)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground border border-border transition flex items-center gap-1"
                    >
                      <Bell className="h-3 w-3" />
                      Remind
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(app)}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 border border-destructive/30 transition"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
        {applications.length} {applications.length === 1 ? 'entry' : 'entries'}
      </div>
    </div>
  )
}
