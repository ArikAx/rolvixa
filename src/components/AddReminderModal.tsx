'use client'

import { useState, useEffect } from 'react'
import { Reminder, ReminderType, REMINDER_TYPES } from '@/types'

interface AddReminderModalProps {
  open: boolean
  applicationId: string
  reminder: Reminder | null
  onClose: () => void
  onSaved: () => void
}

const TYPE_LABELS: Record<ReminderType, string> = {
  EMAIL: 'Email',
  CALL: 'Call',
  LINKEDIN: 'LinkedIn',
  GENERAL: 'General',
}

export default function AddReminderModal({
  open,
  applicationId,
  reminder,
  onClose,
  onSaved,
}: AddReminderModalProps) {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [type, setType] = useState<ReminderType>('GENERAL')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (reminder) {
      setTitle(reminder.title)
      setDueDate(reminder.dueDate.split('T')[0])
      setType(reminder.type)
      setNotes(reminder.notes ?? '')
    } else {
      setTitle('')
      setDueDate('')
      setType('GENERAL')
      setNotes('')
    }
    setError(null)
  }, [reminder, open])

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const payload = {
        applicationId,
        title,
        dueDate,
        type,
        notes: notes || undefined,
      }

      const url = reminder ? `/api/reminders/${reminder.id}` : '/api/reminders'
      const method = reminder ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Failed to save reminder.')
        return
      }

      onSaved()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {reminder ? 'Edit Reminder' : 'Add Reminder'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:text-slate-600 transition"
            aria-label="Close"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="rm-title" className="form-label">Title</label>
            <input
              id="rm-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="Follow up with recruiter"
            />
          </div>

          <div>
            <label htmlFor="rm-dueDate" className="form-label">Due date</label>
            <input
              id="rm-dueDate"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="rm-type" className="form-label">Type</label>
            <select
              id="rm-type"
              value={type}
              onChange={(e) => setType(e.target.value as ReminderType)}
              className="input-field"
            >
              {REMINDER_TYPES.map((t) => (
                <option key={t} value={t}>{TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rm-notes" className="form-label">Notes <span className="text-slate-400 font-normal">(optional)</span></label>
            <textarea
              id="rm-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field resize-none"
              placeholder="Additional details…"
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Saving…' : reminder ? 'Save changes' : 'Add reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
