'use client'

import Link from 'next/link'
import { Application, ApplicationStatus, STATUS_OPTIONS } from '@/types'
import StatusBadge from './StatusBadge'

interface ApplicationsTableProps {
  applications: Application[]
  onStatusChange: (id: string, status: ApplicationStatus) => void
  onEdit: (app: Application) => void
  onDelete: (app: Application) => void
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
}: ApplicationsTableProps) {
  if (applications.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
        <p className="text-2xl">📭</p>
        <p className="mt-3 text-base font-medium text-slate-700">No applications yet</p>
        <p className="mt-1 text-sm text-slate-400">
          Add your first application above to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left">
              <th className="px-4 py-3 font-semibold text-slate-600">Company</th>
              <th className="px-4 py-3 font-semibold text-slate-600">Job Title</th>
              <th className="hidden px-4 py-3 font-semibold text-slate-600 sm:table-cell">
                Work Type
              </th>
              <th className="hidden px-4 py-3 font-semibold text-slate-600 md:table-cell">
                CV
              </th>
              <th className="hidden px-4 py-3 font-semibold text-slate-600 lg:table-cell">
                Date
              </th>
              <th className="px-4 py-3 font-semibold text-slate-600">Status</th>
              <th className="px-4 py-3 font-semibold text-slate-600 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {applications.map((app) => (
              <tr
                key={app.id}
                className="group transition hover:bg-slate-50/70"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/applications/${app.id}`}
                    className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    {app.companyName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-700">{app.jobTitle}</td>
                <td className="hidden px-4 py-3 text-slate-500 sm:table-cell">
                  {app.workType}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">
                  {app.cv ? (
                    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {app.cv.name}
                    </span>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="hidden px-4 py-3 text-slate-500 lg:table-cell">
                  {formatDate(app.applicationDate)}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={app.status}
                    onChange={(e) =>
                      onStatusChange(app.id, e.target.value as ApplicationStatus)
                    }
                    className="cursor-pointer rounded-lg border-none bg-transparent p-0 text-xs font-medium focus:outline-none focus:ring-0"
                    aria-label="Change status"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  {/* Visual badge (not interactive) */}
                  <div className="pointer-events-none mt-0.5">
                    <StatusBadge status={app.status} />
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(app)}
                      className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200 transition"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(app)}
                      className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-800 border border-red-200 transition"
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
      <div className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-400">
        {applications.length} {applications.length === 1 ? 'entry' : 'entries'}
      </div>
    </div>
  )
}
