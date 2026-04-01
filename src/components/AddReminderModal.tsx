'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { Reminder, ReminderType, NotificationMethod, REMINDER_TYPES, REMINDER_TYPE_LABELS } from '@/types'

export type SavedReminder = Reminder & { application: { companyName: string; jobTitle: string } | null }

interface AppOption {
  id: string
  companyName: string
  jobTitle: string
}

interface AddReminderModalProps {
  open: boolean
  applicationId?: string          // pre-selected, locked when coming from app detail
  applications?: AppOption[]      // list for dropdown when standalone
  reminder?: Reminder | null      // if provided → edit mode
  template?: {
    title?: string
    type?: ReminderType
    dueAt?: string  // ISO string, pre-computed
  }
  onClose: () => void
  onSaved: (saved: SavedReminder) => void
}

const BEFORE_OPTIONS = [
  { label: 'At due time', value: 0 },
  { label: '10 minutes before', value: 10 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
]

function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${day}`
}

function splitDueAt(dueAt: string) {
  const d = new Date(dueAt)
  const y = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const date = `${y}-${mo}-${day}`
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const time = h === '23' && m === '59' ? '' : `${h}:${m}`
  return { date, time }
}

export default function AddReminderModal({
  open,
  applicationId,
  applications = [],
  reminder,
  template,
  onClose,
  onSaved,
}: AddReminderModalProps) {
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ReminderType>('GENERAL')
  const [dueDate, setDueDate] = useState(todayStr())
  const [dueTime, setDueTime] = useState('')
  const [linkedAppId, setLinkedAppId] = useState(applicationId ?? '')
  const [notes, setNotes] = useState('')
  const [notificationMethod] = useState<NotificationMethod>('IN_APP')
  const [remindBefore, setRemindBefore] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (reminder) {
      const { date, time } = splitDueAt(reminder.dueAt)
      setTitle(reminder.title)
      setType(reminder.type)
      setDueDate(date)
      setDueTime(time)
      setLinkedAppId(reminder.applicationId ?? applicationId ?? '')
      setNotes(reminder.notes ?? '')
      setRemindBefore(reminder.remindBeforeMinutes ?? 0)
    } else if (template) {
      if (template.title) setTitle(template.title)
      if (template.type) setType(template.type)
      if (template.dueAt) {
        const { date, time } = splitDueAt(template.dueAt)
        setDueDate(date)
        setDueTime(time)
      } else {
        setDueDate(todayStr())
        setDueTime('')
      }
      setLinkedAppId(applicationId ?? '')
      setNotes('')
      setRemindBefore(0)
    } else {
      setTitle('')
      setType('GENERAL')
      setDueDate(todayStr())
      setDueTime('')
      setLinkedAppId(applicationId ?? '')
      setNotes('')
      setRemindBefore(0)
    }
    setError(null)
  }, [reminder, template, open, applicationId])

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)

    const [year, month, day] = dueDate.split('-').map(Number)
    const [hours, minutes] = dueTime ? dueTime.split(':').map(Number) : [23, 59]
    const dueAt = new Date(year, month - 1, day, hours, minutes, 0).toISOString()

    const payload = {
      title,
      type,
      dueAt,
      notes: notes || undefined,
      applicationId: linkedAppId || undefined,
      notificationMethod,
      remindBeforeMinutes: remindBefore > 0 ? remindBefore : null,
    }

    try {
      const url = reminder ? `/api/reminders/${reminder.id}` : '/api/reminders'
      const method = reminder ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json() as SavedReminder & { error?: string }
      if (!res.ok) { setError(data.error ?? 'Failed to save reminder.'); return }
      onSaved(data)
    } catch {
      setError('Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  const isLocked = !!applicationId  // applicationId came as prop → locked

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-card rounded-2xl border border-border shadow-card-lg">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-base font-semibold text-foreground">
            {reminder ? 'Edit Reminder' : 'Add Reminder'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">

          {/* Title */}
          <div>
            <label htmlFor="rm-title" className="block text-xs font-medium text-foreground mb-1.5">Title</label>
            <input
              id="rm-title"
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Follow up with recruiter"
              className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 transition"
            />
          </div>

          {/* Type */}
          <div>
            <label htmlFor="rm-type" className="block text-xs font-medium text-foreground mb-1.5">Type</label>
            <select
              id="rm-type"
              value={type}
              onChange={e => setType(e.target.value as ReminderType)}
              className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition"
            >
              {REMINDER_TYPES.map(t => (
                <option key={t} value={t}>{REMINDER_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>

          {/* Linked application — shown only if not locked */}
          {!isLocked && applications.length > 0 && (
            <div>
              <label htmlFor="rm-app" className="block text-xs font-medium text-foreground mb-1.5">
                Linked application <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <select
                id="rm-app"
                value={linkedAppId}
                onChange={e => setLinkedAppId(e.target.value)}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition"
              >
                <option value="">— No application —</option>
                {applications.map(a => (
                  <option key={a.id} value={a.id}>{a.companyName} · {a.jobTitle}</option>
                ))}
              </select>
            </div>
          )}

          {/* Due date + time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rm-date" className="block text-xs font-medium text-foreground mb-1.5">Due date</label>
              <input
                id="rm-date"
                type="date"
                required
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition"
              />
            </div>
            <div>
              <label htmlFor="rm-time" className="block text-xs font-medium text-foreground mb-1.5">
                Time <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <input
                id="rm-time"
                type="time"
                value={dueTime}
                onChange={e => setDueTime(e.target.value)}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition"
              />
            </div>
          </div>

          {/* Remind before */}
          <div>
            <label htmlFor="rm-before" className="block text-xs font-medium text-foreground mb-1.5">Remind me</label>
            <select
              id="rm-before"
              value={remindBefore}
              onChange={e => setRemindBefore(Number(e.target.value))}
              className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 transition"
            >
              {BEFORE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="rm-notes" className="block text-xs font-medium text-foreground mb-1.5">
              Notes <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              id="rm-notes"
              rows={3}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Additional details…"
              className="w-full rounded-xl bg-background border border-border px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 resize-none transition"
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving…' : reminder ? 'Save changes' : 'Add reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
