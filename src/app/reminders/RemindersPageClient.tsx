'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, Check, Clock, Plus, Pencil, Trash2, AlertCircle, CalendarDays, ChevronRight, AlarmClockOff, Calendar } from 'lucide-react'
import Link from 'next/link'
import { Reminder, REMINDER_TYPE_LABELS } from '@/types'
import { isCalendarEligible } from '@/lib/notificationHelpers'
import AppShell from '@/components/AppShell'
import AddReminderModal, { SavedReminder } from '@/components/AddReminderModal'

type ReminderWithApp = Reminder & { application: { companyName: string; jobTitle: string } | null }

interface AppOption { id: string; companyName: string; jobTitle: string }

interface Props {
  initialReminders: ReminderWithApp[]
  applications: AppOption[]
  userName: string
}

const TYPE_COLORS: Record<string, string> = {
  FOLLOW_UP: 'bg-blue-500/15 text-blue-400',
  INTERVIEW: 'bg-violet-500/15 text-violet-400',
  TASK: 'bg-amber-500/15 text-amber-400',
  MESSAGE: 'bg-sky-500/15 text-sky-400',
  CHECK_IN: 'bg-emerald-500/15 text-emerald-400',
  CV_UPDATE: 'bg-pink-500/15 text-pink-400',
  GENERAL: 'bg-muted text-muted-foreground',
}

function fmtDueAt(dueAt: string) {
  const d = new Date(dueAt)
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1)
  const dDay = new Date(d); dDay.setHours(0, 0, 0, 0)

  let label: string
  if (dDay.getTime() === today.getTime()) label = 'Today'
  else if (dDay.getTime() === tomorrow.getTime()) label = 'Tomorrow'
  else label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

  const h = d.getHours(); const m = d.getMinutes()
  if (!(h === 23 && m === 59)) label += ` at ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
  return label
}

function startOfDay(d = new Date()) {
  const c = new Date(d); c.setHours(0, 0, 0, 0); return c
}

function classify(reminders: ReminderWithApp[]) {
  const todayStart = startOfDay()
  const tomorrowStart = startOfDay(new Date(todayStart.getTime() + 86400000))

  const overdue: ReminderWithApp[] = []
  const today: ReminderWithApp[] = []
  const upcoming: ReminderWithApp[] = []
  const completed: ReminderWithApp[] = []

  for (const r of reminders) {
    if (r.completed) { completed.push(r); continue }
    const due = new Date(r.dueAt)
    if (due < todayStart) { overdue.push(r); continue }
    if (due < tomorrowStart) { today.push(r); continue }
    upcoming.push(r)
  }

  return { overdue, today, upcoming, completed }
}

const SNOOZE_OPTIONS = [
  { label: '10 min', minutes: 10 },
  { label: '1 hour', minutes: 60 },
  { label: 'Tomorrow', minutes: 0 }, // computed dynamically
]

function googleCalUrl(title: string, dueAt: Date): string {
  const fmt = (d: Date) => d.toISOString().replaceAll(/[-:.]/g, '').slice(0, 15) + 'Z'
  const end = new Date(dueAt.getTime() + 60 * 60 * 1000)
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${fmt(dueAt)}/${fmt(end)}`
}

interface ReminderCardProps {
  r: ReminderWithApp
  onToggle: (r: ReminderWithApp) => void
  onEdit: (r: ReminderWithApp) => void
  onDelete: (r: ReminderWithApp) => void
  onSnooze: (r: ReminderWithApp, minutes: number) => void
  togglingId: string | null
  deletingId: string | null
}

function ReminderCard({ r, onToggle, onEdit, onDelete, onSnooze, togglingId, deletingId }: Readonly<ReminderCardProps>) {
  const [snoozeOpen, setSnoozeOpen] = useState(false)
  const overdue = !r.completed && new Date(r.dueAt) < new Date()
  const snoozed = !r.completed && r.snoozedUntil && new Date(r.snoozedUntil) > new Date()
  const calEligible = !r.completed && isCalendarEligible(r.type, new Date(r.dueAt))

  let rowClass = 'border-border bg-card hover:bg-muted/10'
  if (snoozed) rowClass = 'border-amber-500/20 bg-amber-500/5'
  else if (overdue) rowClass = 'border-destructive/30 bg-destructive/5'
  else if (r.completed) rowClass = 'border-border bg-muted/20 opacity-60'

  function handleSnooze(opt: typeof SNOOZE_OPTIONS[number]) {
    let minutes = opt.minutes
    if (minutes === 0) {
      // "Tomorrow" = minutes until tomorrow 9:00 AM
      const tomorrow9 = new Date()
      tomorrow9.setDate(tomorrow9.getDate() + 1)
      tomorrow9.setHours(9, 0, 0, 0)
      minutes = Math.max(1, Math.round((tomorrow9.getTime() - Date.now()) / 60000))
    }
    onSnooze(r, minutes)
    setSnoozeOpen(false)
  }

  return (
    <div className={`flex items-start gap-3 rounded-2xl border px-5 py-4 group transition ${rowClass}`}>
      {/* Checkbox */}
      <button
        onClick={() => onToggle(r)}
        disabled={togglingId === r.id}
        className={`mt-0.5 h-5 w-5 shrink-0 rounded border-2 flex items-center justify-center transition ${
          r.completed ? 'border-primary bg-primary' : overdue ? 'border-destructive hover:border-destructive/80' : 'border-border hover:border-primary'
        }`}
      >
        {r.completed && <Check className="h-3 w-3 text-primary-foreground" />}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className={`text-sm font-semibold text-foreground ${r.completed ? 'line-through text-muted-foreground' : ''}`}>
            {r.title}
          </span>
          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type] ?? TYPE_COLORS.GENERAL}`}>
            {REMINDER_TYPE_LABELS[r.type] ?? r.type}
          </span>
          {snoozed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-400">
              <AlarmClockOff className="h-3 w-3" /> Snoozed
            </span>
          )}
        </div>

        {r.application && (
          <p className="text-xs text-muted-foreground mb-0.5">{r.application.companyName} · {r.application.jobTitle}</p>
        )}

        <p className={`text-xs flex items-center gap-1 ${overdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
          <Clock className="h-3 w-3 shrink-0" />
          {fmtDueAt(r.dueAt)}
          {snoozed && (
            <span className="ml-2 text-amber-400">
              · snoozed until {new Date(r.snoozedUntil!).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </p>

        {r.notes && <p className="mt-1.5 text-xs text-muted-foreground">{r.notes}</p>}

        {/* Calendar buttons */}
        {calEligible && (
          <div className="mt-2 flex items-center gap-2">
            <a
              href={googleCalUrl(r.title, new Date(r.dueAt))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground transition"
            >
              <Calendar className="h-3 w-3" /> Google
            </a>
            <a
              href={`/api/reminders/${r.id}/ics`}
              className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground transition"
            >
              <Calendar className="h-3 w-3" /> Apple/Outlook
            </a>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-1 opacity-100 group-hover:opacity-100 transition shrink-0">
        {/* Snooze */}
        {/* {!r.completed && (
          <div className="relative">
            <button
              onClick={() => setSnoozeOpen(v => !v)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-400 transition"
              title="Snooze"
            >
              <AlarmClockOff className="h-3.5 w-3.5" />
            </button>
            {snoozeOpen && (
              <div className="absolute right-0 top-full mt-1 z-20 w-32 rounded-xl border border-border bg-card shadow-lg py-1">
                {SNOOZE_OPTIONS.map(opt => (
                  <button
                    key={opt.label}
                    onClick={() => handleSnooze(opt)}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-muted transition"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )} */}
        <button
          onClick={() => onEdit(r)}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete(r)}
          disabled={deletingId === r.id}
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

interface SectionProps {
  title: string
  icon: React.ElementType
  iconClass: string
  count: number
  children: React.ReactNode
  emptyText?: string
  defaultOpen?: boolean
}

function Section({ title, icon: Icon, iconClass, count, children, emptyText, defaultOpen = true }: Readonly<SectionProps>) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div>
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 mb-3 w-full text-left group"
      >
        <Icon className={`h-4 w-4 ${iconClass}`} />
        <span className="text-sm font-semibold text-foreground">{title}</span>
        {count > 0 && (
          <span className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${iconClass.includes('destructive') ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground'}`}>
            {count}
          </span>
        )}
        <ChevronRight className={`ml-auto h-4 w-4 text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>
      {open && (
        count === 0 ? (
          emptyText ? <p className="text-sm text-muted-foreground px-1 mb-2">{emptyText}</p> : null
        ) : (
          <div className="space-y-2 mb-2">{children}</div>
        )
      )}
    </div>
  )
}

export default function RemindersPageClient({ initialReminders, applications, userName }: Readonly<Props>) {
  const router = useRouter()
  const [reminders, setReminders] = useState(initialReminders)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState<ReminderWithApp | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function handleSaved(saved: SavedReminder) {
    const r = saved as ReminderWithApp
    setReminders(prev =>
      editingReminder ? prev.map(x => x.id === r.id ? r : x) : [...prev, r]
    )
    setModalOpen(false)
    setEditingReminder(null)
  }

  function refresh() { router.refresh() }

  async function handleToggle(r: ReminderWithApp) {
    setTogglingId(r.id)
    setReminders(prev => prev.map(x => x.id === r.id ? { ...x, completed: !r.completed } : x))
    try {
      await fetch(`/api/reminders/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !r.completed }),
      })
    } finally { setTogglingId(null) }
  }

  async function handleSnooze(r: ReminderWithApp, minutes: number) {
    try {
      const res = await fetch(`/api/reminders/${r.id}/snooze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ minutes }),
      })
      if (res.ok) {
        const updated = await res.json()
        setReminders(prev => prev.map(x => x.id === r.id ? { ...x, snoozedUntil: updated.snoozedUntil, browserNotifSentAt: null } : x))
      }
    } catch { /* ignore */ }
  }

  async function handleDelete(r: ReminderWithApp) {
    if (!confirm(`Delete "${r.title}"?`)) return
    setDeletingId(r.id)
    try {
      const res = await fetch(`/api/reminders/${r.id}`, { method: 'DELETE' })
      if (res.ok) {
        setReminders(prev => prev.filter(x => x.id !== r.id))
      }
    } finally { setDeletingId(null) }
  }

  function handleEdit(r: ReminderWithApp) {
    setEditingReminder(r)
    setModalOpen(true)
  }

  const { overdue, today, upcoming, completed } = classify(reminders)
  const activeCount = overdue.length + today.length + upcoming.length

  const sharedCardProps = { togglingId, deletingId, onToggle: handleToggle, onEdit: handleEdit, onDelete: handleDelete, onSnooze: handleSnooze }

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Reminders</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {activeCount === 0 ? 'All caught up' : `${activeCount} active${overdue.length > 0 ? ` · ${overdue.length} overdue` : ''}`}
            </p>
          </div>
          <button
            onClick={() => { setEditingReminder(null); setModalOpen(true) }}
            className="flex items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" />
            Add Reminder
          </button>
        </div>

        {reminders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card py-20 text-center">
            <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-base font-semibold text-foreground">No reminders yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add a reminder to stay on top of your job search</p>
            <button
              onClick={() => setModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
            >
              <Plus className="h-4 w-4" /> Add Reminder
            </button>
          </div>
        ) : (
          <div className="space-y-8">

            <Section title="Overdue" icon={AlertCircle} iconClass="text-destructive" count={overdue.length} defaultOpen={true}>
              {overdue.map(r => <ReminderCard key={r.id} r={r} {...sharedCardProps} />)}
            </Section>

            <Section title="Today" icon={Bell} iconClass="text-amber-400" count={today.length} defaultOpen={true} emptyText="Nothing due today.">
              {today.map(r => <ReminderCard key={r.id} r={r} {...sharedCardProps} />)}
            </Section>

            <Section title="Upcoming" icon={CalendarDays} iconClass="text-primary" count={upcoming.length} defaultOpen={true} emptyText="No upcoming reminders.">
              {upcoming.map(r => <ReminderCard key={r.id} r={r} {...sharedCardProps} />)}
            </Section>

            {completed.length > 0 && (
              <Section title="Completed" icon={Check} iconClass="text-emerald-400" count={completed.length} defaultOpen={false}>
                {completed.map(r => <ReminderCard key={r.id} r={r} {...sharedCardProps} />)}
              </Section>
            )}
          </div>
        )}
      </div>

      <AddReminderModal
        open={modalOpen}
        applications={applications}
        reminder={editingReminder}
        onClose={() => { setModalOpen(false); setEditingReminder(null) }}
        onSaved={handleSaved}
      />
    </AppShell>
  )
}
