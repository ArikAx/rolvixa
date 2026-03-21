'use client'

import { useState, useEffect, useCallback } from 'react'
import { Reminder } from '@/types'
import AddReminderModal from './AddReminderModal'

interface ReminderListProps {
  applicationId: string
  initialReminders: Reminder[]
  onChanged?: () => void
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function isOverdue(reminder: Reminder) {
  return !reminder.completed && new Date(reminder.dueDate) < new Date()
}

const TYPE_LABELS: Record<string, string> = {
  EMAIL: 'Email',
  CALL: 'Call',
  LINKEDIN: 'LinkedIn',
  GENERAL: 'General',
}

const TYPE_COLORS: Record<string, string> = {
  EMAIL: 'bg-blue-100 text-blue-700',
  CALL: 'bg-green-100 text-green-700',
  LINKEDIN: 'bg-sky-100 text-sky-700',
  GENERAL: 'bg-slate-100 text-slate-600',
}

export default function ReminderList({
  applicationId,
  initialReminders,
  onChanged,
}: ReminderListProps) {
  const [reminders, setReminders] = useState<Reminder[]>(initialReminders)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchReminders = useCallback(async () => {
    try {
      const res = await fetch(`/api/reminders?applicationId=${applicationId}`)
      if (res.ok) {
        const data = await res.json()
        setReminders(data)
      }
    } catch {
      // silently fail
    }
  }, [applicationId])

  useEffect(() => {
    setReminders(initialReminders)
  }, [initialReminders])

  async function handleToggle(reminder: Reminder) {
    setTogglingId(reminder.id)
    try {
      await fetch(`/api/reminders/${reminder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !reminder.completed }),
      })
      await fetchReminders()
      onChanged?.()
    } finally {
      setTogglingId(null)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this reminder?')) return
    setDeletingId(id)
    try {
      await fetch(`/api/reminders/${id}`, { method: 'DELETE' })
      await fetchReminders()
      onChanged?.()
    } finally {
      setDeletingId(null)
    }
  }

  function handleEdit(reminder: Reminder) {
    setEditingReminder(reminder)
    setModalOpen(true)
  }

  function handleAdd() {
    setEditingReminder(null)
    setModalOpen(true)
  }

  async function handleSaved() {
    setModalOpen(false)
    setEditingReminder(null)
    await fetchReminders()
    onChanged?.()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="section-title">Reminders</h2>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
        >
          + Add Reminder
        </button>
      </div>

      {reminders.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center">
          <p className="text-sm text-slate-400">No reminders yet. Add one above.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {reminders.map((reminder) => {
            const overdue = isOverdue(reminder)
            return (
              <div
                key={reminder.id}
                className={[
                  'flex items-start gap-3 rounded-lg border px-4 py-3 transition',
                  overdue
                    ? 'border-red-300 bg-red-50'
                    : reminder.completed
                    ? 'border-slate-200 bg-slate-50 opacity-70'
                    : 'border-slate-200 bg-white',
                ].join(' ')}
              >
                <button
                  type="button"
                  disabled={togglingId === reminder.id}
                  onClick={() => handleToggle(reminder)}
                  className={[
                    'mt-0.5 h-4 w-4 shrink-0 rounded border transition',
                    reminder.completed
                      ? 'border-indigo-500 bg-indigo-500'
                      : 'border-slate-300 bg-white',
                  ].join(' ')}
                  aria-label={reminder.completed ? 'Mark incomplete' : 'Mark complete'}
                >
                  {reminder.completed && (
                    <svg viewBox="0 0 16 16" fill="white" className="h-4 w-4">
                      <path d="M13.78 4.22a.75.75 0 010 1.06l-7.25 7.25a.75.75 0 01-1.06 0L2.22 9.28a.75.75 0 011.06-1.06L6 10.94l6.72-6.72a.75.75 0 011.06 0z" />
                    </svg>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={[
                        'text-sm font-medium',
                        reminder.completed ? 'line-through text-slate-400' : 'text-slate-900',
                      ].join(' ')}
                    >
                      {reminder.title}
                    </span>
                    <span
                      className={[
                        'inline-flex rounded-full px-2 py-0.5 text-xs font-medium',
                        TYPE_COLORS[reminder.type] ?? TYPE_COLORS.GENERAL,
                      ].join(' ')}
                    >
                      {TYPE_LABELS[reminder.type] ?? reminder.type}
                    </span>
                    {overdue && (
                      <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                        Overdue
                      </span>
                    )}
                  </div>
                  <p className={['text-xs mt-0.5', overdue ? 'text-red-600' : 'text-slate-400'].join(' ')}>
                    Due {formatDate(reminder.dueDate)}
                  </p>
                  {reminder.notes && (
                    <p className="mt-1 text-xs text-slate-500">{reminder.notes}</p>
                  )}
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(reminder)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 transition"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === reminder.id}
                    onClick={() => handleDelete(reminder.id)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-red-500 hover:bg-red-50 transition"
                  >
                    Delete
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
        onClose={() => {
          setModalOpen(false)
          setEditingReminder(null)
        }}
        onSaved={handleSaved}
      />
    </div>
  )
}
