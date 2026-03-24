'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Clock, Calendar, ChevronRight, Check } from 'lucide-react'
import { Reminder } from '@/types'
import AppShell from '@/components/AppShell'

type View = 'List' | 'Calendar'

const TYPE_COLORS: Record<string, string> = {
  EMAIL: 'bg-status-applied',
  CALL: 'bg-status-offer',
  LINKEDIN: 'bg-status-interview',
  GENERAL: 'bg-primary',
}

const TYPE_LABELS: Record<string, string> = {
  EMAIL: 'Email',
  CALL: 'Call',
  LINKEDIN: 'LinkedIn',
  GENERAL: 'General',
}

type ReminderWithApp = Reminder & { application: { companyName: string; jobTitle: string } }

function fmtDate(dateStr: string) {
  const d = new Date(dateStr)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)
  d.setHours(0, 0, 0, 0)
  if (d.getTime() === today.getTime()) return 'Today'
  if (d.getTime() === tomorrow.getTime()) return 'Tomorrow'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function isOverdue(r: Reminder) {
  return !r.completed && new Date(r.dueDate) < new Date()
}

interface Props {
  initialReminders: ReminderWithApp[]
  userName: string
}

export default function RemindersPageClient({ initialReminders, userName }: Props) {
  const router = useRouter()
  const [view, setView] = useState<View>('List')
  const [reminders, setReminders] = useState(initialReminders)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function refresh() { router.refresh() }

  async function handleToggle(r: ReminderWithApp) {
    setTogglingId(r.id)
    // Optimistic update
    setReminders(prev => prev.map(x => x.id === r.id ? { ...x, completed: !r.completed } : x))
    try {
      await fetch(`/api/reminders/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !r.completed }),
      })
    } finally {
      setTogglingId(null)
    }
  }

  async function handleDelete(r: ReminderWithApp) {
    if (!confirm(`Delete reminder "${r.title}"?`)) return
    setDeletingId(r.id)
    try {
      await fetch(`/api/reminders/${r.id}`, { method: 'DELETE' })
      refresh()
    } finally {
      setDeletingId(null)
    }
  }

  // Calendar helpers
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = now.getDate()

  const reminderDays = new Set(
    reminders
      .filter(r => !r.completed)
      .map(r => {
        const d = new Date(r.dueDate)
        return d.getFullYear() === year && d.getMonth() === month ? d.getDate() : null
      })
      .filter(Boolean)
  )

  const todayReminders = reminders.filter(r => {
    const d = new Date(r.dueDate)
    d.setHours(0, 0, 0, 0)
    const t = new Date(); t.setHours(0, 0, 0, 0)
    return d.getTime() === t.getTime() && !r.completed
  })

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Reminders</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{reminders.filter(r => !r.completed).length} active</p>
          </div>
          <div className="flex items-center gap-3">
            {/* View toggle — desktop */}
            <div className="hidden sm:flex items-center bg-muted rounded-xl p-1 gap-1">
              {(['List', 'Calendar'] as View[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    view === v ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile view toggle */}
        <div className="sm:hidden flex items-center bg-muted rounded-xl p-1 gap-1 mb-4 w-fit">
          {(['List', 'Calendar'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                view === v ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        {view === 'List' ? (
          reminders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card py-16 text-center">
              <p className="text-base font-semibold text-foreground">No reminders yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Open an application to add reminders</p>
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
              <div className="divide-y divide-border">
                {reminders.map((r) => {
                  const overdue = isOverdue(r)
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center gap-4 px-5 py-4 transition-colors group ${
                        r.completed ? 'opacity-60' : overdue ? 'bg-destructive/5' : 'hover:bg-muted/20'
                      }`}
                    >
                      {/* Checkbox */}
                      <button
                        onClick={() => handleToggle(r)}
                        disabled={togglingId === r.id}
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${
                          r.completed
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border hover:border-primary'
                        }`}
                      >
                        {r.completed && <Check className="h-3 w-3" />}
                      </button>

                      {/* Color dot */}
                      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${overdue ? 'bg-destructive' : TYPE_COLORS[r.type] ?? 'bg-primary'}`} />

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold text-foreground ${r.completed ? 'line-through' : ''}`}>{r.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {r.application.companyName} · {TYPE_LABELS[r.type] ?? r.type}
                        </p>
                      </div>

                      {/* Date */}
                      <div className="text-right shrink-0">
                        <p className={`text-sm font-medium flex items-center gap-1.5 justify-end ${overdue ? 'text-destructive' : 'text-foreground'}`}>
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          {fmtDate(r.dueDate)}
                        </p>
                        {r.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[160px]">{r.notes}</p>}
                      </div>

                      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />

                      {/* Delete */}
                      <button
                        onClick={() => handleDelete(r)}
                        disabled={deletingId === r.id}
                        className="text-xs text-destructive hover:text-destructive/80 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      >
                        {deletingId === r.id ? '…' : 'Delete'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        ) : (
          <div className="bg-card rounded-2xl border border-border shadow-card p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" /> {monthName}
              </h2>
            </div>

            {/* Day labels */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Empty cells for first day offset */}
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const hasDot = reminderDays.has(day)
                const isToday = day === today
                return (
                  <div
                    key={day}
                    className={`relative flex flex-col items-center py-2 rounded-xl transition-all cursor-default ${
                      isToday ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-foreground'
                    }`}
                  >
                    <span className="text-sm font-medium">{day}</span>
                    {hasDot && (
                      <span className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${isToday ? 'bg-primary-foreground opacity-70' : 'bg-primary'}`} />
                    )}
                  </div>
                )
              })}
            </div>

            {/* Today's reminders */}
            {todayReminders.length > 0 && (
              <div className="mt-5 pt-5 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                  Today — {now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
                </p>
                <div className="space-y-2">
                  {todayReminders.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl bg-accent/60">
                      <div className={`w-2 h-2 rounded-full ${TYPE_COLORS[r.type] ?? 'bg-primary'}`} />
                      <div>
                        <p className="text-sm font-semibold text-foreground">{r.application.companyName} · {r.title}</p>
                        <p className="text-xs text-muted-foreground">{TYPE_LABELS[r.type]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Link to add reminders via applications */}
        <p className="mt-4 text-center text-xs text-muted-foreground">
          To add reminders, open an application and use the Reminders section.
        </p>
      </div>
    </AppShell>
  )
}
