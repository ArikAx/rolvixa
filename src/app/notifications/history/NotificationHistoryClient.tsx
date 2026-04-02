'use client'

import { useEffect, useState } from 'react'
import { Bell, Mail, Monitor, AlarmClockOff, ChevronLeft, ChevronRight } from 'lucide-react'
import AppShell from '@/components/AppShell'

interface LogEntry {
  id: string
  channel: string
  status: string
  detail: string | null
  createdAt: string
  reminder: {
    id: string
    title: string
    type: string
    dueAt: string
    application: { companyName: string; jobTitle: string } | null
  }
}

interface Props {
  userName: string
}

const CHANNEL_ICON: Record<string, typeof Bell> = {
  browser: Monitor,
  email: Mail,
  email_digest: Mail,
}

const CHANNEL_LABEL: Record<string, string> = {
  browser: 'Browser',
  email: 'Email',
  email_digest: 'Digest',
}

const STATUS_STYLE: Record<string, string> = {
  sent: 'bg-emerald-500/15 text-emerald-400',
  failed: 'bg-destructive/15 text-destructive',
  snoozed: 'bg-amber-500/15 text-amber-400',
}

export default function NotificationHistoryClient({ userName }: Readonly<Props>) {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/notifications/history?page=${page}&limit=20`)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then(data => {
        setLogs(data.logs ?? [])
        setPages(data.pages ?? 1)
        setTotal(data.total ?? 0)
      })
      .catch(() => { setLogs([]); setTotal(0); setPages(1) })
      .finally(() => setLoading(false))
  }, [page])

  function fmtDate(iso: string) {
    const d = new Date(iso)
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Notification History</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {total === 0 ? 'No notifications yet' : `${total} notification${total !== 1 ? 's' : ''}`}
          </p>
        </div>

        {loading ? (
          <div className="text-center py-20 text-muted-foreground text-sm">Loading…</div>
        ) : logs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card py-20 text-center">
            <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-base font-semibold text-foreground">No notification history</p>
            <p className="mt-1 text-sm text-muted-foreground">Notifications will appear here once sent</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {logs.map(log => {
                const Icon = CHANNEL_ICON[log.channel] ?? Bell
                const channelLabel = CHANNEL_LABEL[log.channel] ?? log.channel
                const statusClass = STATUS_STYLE[log.status] ?? 'bg-muted text-muted-foreground'
                const StatusIcon = log.status === 'snoozed' ? AlarmClockOff : null

                return (
                  <div key={log.id} className="flex items-start gap-3 rounded-2xl border border-border bg-card px-5 py-4">
                    <div className="mt-0.5 h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-0.5">
                        <span className="text-sm font-semibold text-foreground">{log.reminder.title}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${statusClass}`}>
                          {StatusIcon && <StatusIcon className="h-3 w-3" />}
                          {log.status}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          {channelLabel}
                        </span>
                      </div>
                      {log.reminder.application && (
                        <p className="text-xs text-muted-foreground">{log.reminder.application.companyName} · {log.reminder.application.jobTitle}</p>
                      )}
                      {log.detail && <p className="text-xs text-muted-foreground mt-1">{log.detail}</p>}
                      <p className="text-xs text-muted-foreground/60 mt-1">{fmtDate(log.createdAt)}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-6">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted disabled:opacity-30 transition"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {pages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(pages, p + 1))}
                  disabled={page >= pages}
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted disabled:opacity-30 transition"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  )
}
