'use client'

import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { shouldBrowserNotify, hasSpecificTime, notificationBody } from '@/lib/notificationHelpers'

// ── Types ─────────────────────────────────────────────────────────────────────

type Permission = NotificationPermission | 'unsupported'

interface NotifCtx {
  permission: Permission
  enabled: boolean
  requestPermission: () => Promise<void>
  sendTest: () => void
}

const Ctx = createContext<NotifCtx>({
  permission: 'default',
  enabled: false,
  requestPermission: async () => {},
  sendTest: () => {},
})

export const useNotifications = () => useContext(Ctx)

// ── Helpers ───────────────────────────────────────────────────────────────────

function getPermission(): Permission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

type ReminderRow = {
  id: string
  title: string
  type: string
  dueAt: string
  completed: boolean
  remindBeforeMinutes: number | null
  snoozedUntil: string | null
  browserNotifSentAt: string | null
  application: { companyName: string } | null
}

// ── Provider ──────────────────────────────────────────────────────────────────

const POLL_INTERVAL = 60_000 // check every minute

export default function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const [permission, setPermission] = useState<Permission>('default')
  const [enabled, setEnabled] = useState(false)
  const firedRef = useRef(new Set<string>())

  // Sync permission on mount
  useEffect(() => {
    setPermission(getPermission())
  }, [])

  // Fetch user preference
  useEffect(() => {
    if (!session?.user) return
    fetch('/api/account/notifications')
      .then(r => r.json())
      .then(d => { if (d.browserNotifEnabled !== undefined) setEnabled(d.browserNotifEnabled) })
      .catch(() => {})
  }, [session?.user])

  const requestPermission = useCallback(async () => {
    if (getPermission() === 'unsupported') return
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === 'granted') {
      setEnabled(true)
      await fetch('/api/account/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ browserNotifEnabled: true }),
      })
    }
  }, [])

  const sendTest = useCallback(() => {
    if (getPermission() !== 'granted') return
    new Notification('Rolvixa', {
      body: 'Browser notifications are working!',
      icon: '/favicon.ico',
      tag: 'test',
    })
  }, [])

  // ── Polling loop ──────────────────────────────────────────────────────────

  useEffect(() => {
    if (!session?.user || permission !== 'granted' || !enabled) return

    async function check() {
      try {
        const res = await fetch('/api/reminders/due')
        if (!res.ok) return
        const reminders: ReminderRow[] = await res.json()
        const now = Date.now()

        for (const r of reminders) {
          if (firedRef.current.has(r.id)) continue
          if (r.completed || r.browserNotifSentAt) continue

          const dueAt = new Date(r.dueAt)
          if (!shouldBrowserNotify(r.type, dueAt)) continue

          // Check snooze
          if (r.snoozedUntil && new Date(r.snoozedUntil).getTime() > now) continue

          const offsetMs = (r.remindBeforeMinutes ?? 0) * 60 * 1000
          const triggerAt = dueAt.getTime() - offsetMs
          if (triggerAt > now) continue

          // Fire
          const { body } = notificationBody(r.title, r.type, dueAt, r.application?.companyName)
          new Notification('Rolvixa', {
            body,
            icon: '/favicon.ico',
            tag: `reminder-${r.id}`,
          })

          firedRef.current.add(r.id)

          // Mark sent server-side
          fetch(`/api/reminders/${r.id}/browser-notified`, { method: 'POST' }).catch(() => {})
        }
      } catch { /* silent */ }
    }

    check()
    const interval = setInterval(check, POLL_INTERVAL)
    return () => clearInterval(interval)
  }, [session?.user, permission, enabled])

  return (
    <Ctx.Provider value={{ permission, enabled, requestPermission, sendTest }}>
      {children}
    </Ctx.Provider>
  )
}
