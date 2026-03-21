'use client'

import { useMemo } from 'react'
import { Reminder } from '@/types'

interface RemindersWidgetProps {
  reminders: Reminder[]
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function RemindersWidget({ reminders }: RemindersWidgetProps) {
  const now = new Date()
  const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const { overdue, dueSoon, upcoming } = useMemo(() => {
    const incomplete = reminders.filter((r) => !r.completed)
    const overdue = incomplete.filter((r) => new Date(r.dueDate) < now)
    const dueSoon = incomplete.filter((r) => {
      const d = new Date(r.dueDate)
      return d >= now && d <= sevenDaysLater
    })
    const upcoming = incomplete
      .filter((r) => new Date(r.dueDate) >= now)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 3)
    return { overdue, dueSoon, upcoming }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminders])

  if (reminders.length === 0) return null

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="section-title">Reminders</h2>
      </div>
      <div className="card-body space-y-4">
        <div className="flex flex-wrap gap-3">
          {overdue.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" />
              <span className="text-sm font-medium text-red-700">
                {overdue.length} overdue
              </span>
            </div>
          )}
          {dueSoon.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
              <span className="text-sm font-medium text-amber-700">
                {dueSoon.length} due this week
              </span>
            </div>
          )}
          {overdue.length === 0 && dueSoon.length === 0 && (
            <span className="text-sm text-slate-500">No urgent reminders.</span>
          )}
        </div>

        {upcoming.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Upcoming</p>
            {upcoming.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
              >
                <span className="text-sm text-slate-800 truncate">{r.title}</span>
                <span className="ml-3 shrink-0 text-xs text-slate-400">{formatDate(r.dueDate)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
