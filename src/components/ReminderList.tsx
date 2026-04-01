'use client'

import { useState, useEffect, useCallback } from 'react'
import { Bell, Check, Clock, Pencil, Trash2 } from 'lucide-react'
import { Reminder, REMINDER_TYPE_LABELS } from '@/types'
import AddReminderModal from './AddReminderModal'

interface ReminderListProps {
  applicationId: string
  initialReminders: Reminder[]
  onChanged?: () => void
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
  const hasTime = !(h === 23 && m === 59)
  if (hasTime) {
    label += ` at ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
  }
  return label
}

function isOverdue(r: Reminder) {
  return !r.completed && new Date(r.dueAt) < new Date()
}

export default function ReminderList({ applicationId, initialReminders, onChanged }: Readonly<ReminderListProps>) {
  const [reminders, setReminders] = useState<Reminder[]>(initialReminders)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchReminders = useCallback(async () => {
    try {
      const res = await fetch(`/api/reminders?applicationId=${applicationId}`)
      if (res.ok) setReminders(await res.json())
    } catch { /* silent */ }
  }, [applicationId])

  useEffect(() => { setReminders(initialReminders) }, [initialReminders])

  async function handleToggle(r: Reminder) {
    setTogglingId(r.id)
    setReminders(prev => prev.map(x => x.id === r.id ? { ...x, completed: !r.completed } : x))
    try {
      await fetch(`/api/reminders/${r.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !r.completed }),
      })
      await fetchReminders()
      onChanged?.()
    } finally { setTogglingId(null) }
  }

  async function handleDelete(r: Reminder) {
    if (!confirm(`Delete "${r.title}"?`)) return
    setDeletingId(r.id)
    try {
      await fetch(`/api/reminders/${r.id}`, { method: 'DELETE' })
      await fetchReminders()
      onChanged?.()
    } finally { setDeletingId(null) }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide">Reminders</h2>
        </div>
        <button
          type="button"
          onClick={() => { setEditingReminder(null); setModalOpen(true) }}
          className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition"
        >
          + Add Reminder
        </button>
      </div>

      {reminders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-10 text-center">
          <p className="text-sm text-muted-foreground">No reminders yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {reminders.map(r => {
            const overdue = isOverdue(r)
            let rowClass = 'border-border bg-background hover:bg-muted/20'
            if (overdue) rowClass = 'border-destructive/30 bg-destructive/5'
            else if (r.completed) rowClass = 'border-border bg-muted/30 opacity-60'

            return (
              <div
                key={r.id}
                className={`flex items-start gap-3 rounded-xl border px-4 py-3 transition group ${rowClass}`}
              >
                {/* Checkbox */}
                <button
                  type="button"
                  disabled={togglingId === r.id}
                  onClick={() => handleToggle(r)}
                  className={`mt-0.5 h-4 w-4 shrink-0 rounded border flex items-center justify-center transition ${
                    r.completed ? 'border-primary bg-primary' : 'border-border hover:border-primary'
                  }`}
                >
                  {r.completed && <Check className="h-2.5 w-2.5 text-primary-foreground" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                    <span className={`text-sm font-medium text-foreground ${r.completed ? 'line-through text-muted-foreground' : ''}`}>
                      {r.title}
                    </span>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type] ?? TYPE_COLORS.GENERAL}`}>
                      {REMINDER_TYPE_LABELS[r.type] ?? r.type}
                    </span>
                    {overdue && (
                      <span className="inline-flex rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive">
                        Overdue
                      </span>
                    )}
                  </div>
                  <p className={`text-xs flex items-center gap-1 ${overdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                    <Clock className="h-3 w-3 shrink-0" />
                    {fmtDueAt(r.dueAt)}
                  </p>
                  {r.notes && <p className="mt-1 text-xs text-muted-foreground">{r.notes}</p>}
                </div>

                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                  <button
                    type="button"
                    onClick={() => { setEditingReminder(r); setModalOpen(true) }}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === r.id}
                    onClick={() => handleDelete(r)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <AddReminderModal
        open={modalOpen}
        applicationId={applicationId}
        reminder={editingReminder}
        onClose={() => { setModalOpen(false); setEditingReminder(null) }}
        onSaved={async () => { setModalOpen(false); setEditingReminder(null); await fetchReminders(); onChanged?.() }}
      />
    </div>
  )
}
