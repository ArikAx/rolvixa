'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Bell } from 'lucide-react'
import PasswordInput from '@/components/auth/PasswordInput'
import PasswordStrength from '@/components/auth/PasswordStrength'
import { useNotifications } from '@/components/NotificationProvider'

type ReminderEmailMode = 'INDIVIDUAL' | 'DIGEST' | 'DIGEST_AND_URGENT' | 'NONE'

const REMINDER_EMAIL_OPTIONS: { value: ReminderEmailMode; label: string; description: string }[] = [
  { value: 'DIGEST_AND_URGENT', label: 'Smart (recommended)', description: 'One digest per day + individual emails for interviews' },
  { value: 'DIGEST',            label: 'Daily digest only',   description: 'One summary email per day with all reminders grouped' },
  { value: 'INDIVIDUAL',        label: 'One per reminder',    description: 'Separate email for every reminder' },
  { value: 'NONE',              label: 'No emails',           description: 'Reminders are only visible inside the app' },
]

interface Props {
  mfaEnabled: boolean
  emailVerified: boolean
  reminderEmailMode: ReminderEmailMode
}

export default function SecuritySettingsClient({ mfaEnabled: initialMfaEnabled, emailVerified, reminderEmailMode: initialReminderEmailMode }: Props) {
  const { update } = useSession()
  const router = useRouter()

  // Change password state
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwSuccess, setPwSuccess] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)

  // MFA state
  const [mfaEnabled, setMfaEnabled] = useState(initialMfaEnabled)
  const [mfaStep, setMfaStep] = useState<'idle' | 'setup' | 'confirm' | 'recoveryCodes' | 'disable'>('idle')
  const [mfaSecret, setMfaSecret] = useState('')
  const [mfaQrCode, setMfaQrCode] = useState('')
  const [mfaCode, setMfaCode] = useState('')
  const [mfaDisablePw, setMfaDisablePw] = useState('')
  const [mfaDisableCode, setMfaDisableCode] = useState('')
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([])
  const [mfaError, setMfaError] = useState<string | null>(null)
  const [mfaLoading, setMfaLoading] = useState(false)

  // Notification preferences
  const [emailMode, setEmailMode] = useState<ReminderEmailMode>(initialReminderEmailMode)
  const [notifSaving, setNotifSaving] = useState(false)
  const [notifSaved, setNotifSaved] = useState(false)

  async function handleChangeEmailMode(mode: ReminderEmailMode) {
    setEmailMode(mode)
    setNotifSaving(true)
    setNotifSaved(false)
    try {
      await fetch('/api/account/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminderEmailMode: mode }),
      })
      setNotifSaved(true)
      setTimeout(() => setNotifSaved(false), 2500)
    } finally {
      setNotifSaving(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    setPwError(null)
    setPwSuccess(false)
    if (newPw !== confirmPw) { setPwError('Passwords do not match.'); return }
    if (newPw.length < 8) { setPwError('New password must be at least 8 characters.'); return }
    setPwLoading(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw, confirmPassword: confirmPw }),
      })
      const data = await res.json()
      if (!res.ok) { setPwError(data.error ?? 'Failed to change password.'); return }
      setPwSuccess(true)
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
    } finally {
      setPwLoading(false)
    }
  }

  async function startMfaSetup() {
    setMfaLoading(true); setMfaError(null)
    try {
      const res = await fetch('/api/auth/mfa/setup')
      const data = await res.json()
      setMfaSecret(data.secret); setMfaQrCode(data.qrCode); setMfaStep('setup')
    } finally { setMfaLoading(false) }
  }

  async function confirmMfaSetup(e: React.FormEvent) {
    e.preventDefault(); setMfaError(null); setMfaLoading(true)
    try {
      const res = await fetch('/api/auth/mfa/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: mfaSecret, code: mfaCode }),
      })
      const data = await res.json()
      if (!res.ok) { setMfaError(data.error ?? 'Invalid code.'); return }
      setRecoveryCodes(data.recoveryCodes)
      setMfaEnabled(true)
      setMfaStep('recoveryCodes')
      await update({ mfaEnabled: true, mfaVerified: true })
    } finally { setMfaLoading(false) }
  }

  async function handleDisableMfa(e: React.FormEvent) {
    e.preventDefault(); setMfaError(null); setMfaLoading(true)
    try {
      const res = await fetch('/api/auth/mfa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: mfaDisablePw, code: mfaDisableCode }),
      })
      const data = await res.json()
      if (!res.ok) { setMfaError(data.error ?? 'Failed to disable MFA.'); return }
      setMfaEnabled(false); setMfaStep('idle')
      router.refresh()
    } finally { setMfaLoading(false) }
  }

  return (
    <div className="space-y-6">
      {/* Email verification status */}
      <div className="card">
        <div className="card-header">
          <h2 className="section-title">Email verification</h2>
        </div>
        <div className="card-body">
          {emailVerified ? (
            <p className="text-sm text-emerald-600 font-medium">✓ Email verified</p>
          ) : (
            <p className="text-sm text-amber-600">Your email is not verified. Check your inbox for a verification link.</p>
          )}
        </div>
      </div>

      {/* Change password */}
      <div className="card">
        <div className="card-header">
          <h2 className="section-title">Change password</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <PasswordInput id="currentPw" label="Current password" autoComplete="current-password" required
              value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} placeholder="Current password" />
            <div>
              <PasswordInput id="newPw" label="New password" autoComplete="new-password" required
                value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="At least 8 characters" />
              <PasswordStrength password={newPw} />
            </div>
            <PasswordInput id="confirmPw" label="Confirm new password" autoComplete="new-password" required
              value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} placeholder="Repeat new password" />
            {pwError && <p className="form-error">{pwError}</p>}
            {pwSuccess && <p className="text-sm text-emerald-600">Password changed successfully.</p>}
            <button type="submit" disabled={pwLoading} className="btn-primary">
              {pwLoading ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </div>
      </div>

      {/* MFA */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="section-title">Two-factor authentication</h2>
          {mfaEnabled && <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Enabled</span>}
        </div>
        <div className="card-body space-y-4">
          {mfaStep === 'idle' && !mfaEnabled && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Add an authenticator app for an extra layer of security.</p>
              <button onClick={startMfaSetup} disabled={mfaLoading} className="btn-primary">
                {mfaLoading ? 'Loading…' : 'Set up authenticator'}
              </button>
            </div>
          )}

          {mfaStep === 'setup' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.), then enter the 6-digit code below.</p>
              {mfaQrCode && <img src={mfaQrCode} alt="QR code" className="w-48 h-48 border border-slate-200 rounded-lg" />}
              <p className="text-xs text-slate-400 font-mono break-all">Manual entry: {mfaSecret}</p>
              <form onSubmit={confirmMfaSetup} className="space-y-3">
                <div>
                  <label className="form-label">Verification code</label>
                  <input type="text" inputMode="numeric" maxLength={6} required
                    value={mfaCode} onChange={(e) => setMfaCode(e.target.value)}
                    className="input-field tracking-widest text-center text-lg w-40" placeholder="000000" />
                </div>
                {mfaError && <p className="form-error">{mfaError}</p>}
                <div className="flex gap-2">
                  <button type="submit" disabled={mfaLoading} className="btn-primary">
                    {mfaLoading ? 'Verifying…' : 'Enable'}
                  </button>
                  <button type="button" onClick={() => setMfaStep('idle')}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {mfaStep === 'recoveryCodes' && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-amber-700">Save these recovery codes somewhere safe. Each can only be used once.</p>
              <div className="grid grid-cols-2 gap-2">
                {recoveryCodes.map((code) => (
                  <code key={code} className="rounded bg-slate-100 px-2 py-1 text-xs font-mono text-slate-800">{code}</code>
                ))}
              </div>
              <button onClick={() => setMfaStep('idle')} className="btn-primary">
                I&apos;ve saved my recovery codes
              </button>
            </div>
          )}

          {mfaStep === 'idle' && mfaEnabled && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Your account is protected with an authenticator app.</p>
              <button onClick={() => setMfaStep('disable')}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition">
                Disable MFA
              </button>
            </div>
          )}

          {mfaStep === 'disable' && (
            <form onSubmit={handleDisableMfa} className="space-y-4 max-w-sm">
              <p className="text-sm text-slate-600">Enter your password and current MFA code to disable two-factor authentication.</p>
              <PasswordInput id="disablePw" label="Password" autoComplete="current-password" required
                value={mfaDisablePw} onChange={(e) => setMfaDisablePw(e.target.value)} placeholder="Your password" />
              <div>
                <label className="form-label">Authenticator code</label>
                <input type="text" inputMode="numeric" maxLength={6} required
                  value={mfaDisableCode} onChange={(e) => setMfaDisableCode(e.target.value)}
                  className="input-field tracking-widest text-center text-lg w-40" placeholder="000000" />
              </div>
              {mfaError && <p className="form-error">{mfaError}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={mfaLoading}
                  className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition">
                  {mfaLoading ? 'Disabling…' : 'Disable MFA'}
                </button>
                <button type="button" onClick={() => { setMfaStep('idle'); setMfaError(null) }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-2xl border border-border bg-card p-6 mt-6">
        <h2 className="text-base font-semibold text-foreground mb-1">Notifications</h2>
        <p className="text-sm text-muted-foreground mb-5">Choose how you want to be notified about reminders.</p>

        {/* Email mode */}
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Email</p>
        <fieldset disabled={notifSaving} className="space-y-3">
          {REMINDER_EMAIL_OPTIONS.map(opt => (
            <label
              key={opt.value}
              aria-label={opt.label}
              className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition ${
                emailMode === opt.value ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/30'
              }`}
            >
              <input
                type="radio"
                name="emailMode"
                value={opt.value}
                checked={emailMode === opt.value}
                onChange={() => handleChangeEmailMode(opt.value)}
                className="mt-0.5 accent-primary"
              />
              <div>
                <p className="text-sm font-medium text-foreground">{opt.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{opt.description}</p>
              </div>
            </label>
          ))}
        </fieldset>
        {notifSaved && <p className="text-xs text-emerald-500 mt-3">Preferences saved.</p>}

        {/* Browser notifications */}
        <BrowserNotifSection />
      </div>
    </div>
  )
}

// ── Browser Notifications Sub-section ──────────────────────────────────────

function BrowserNotifSection() {
  const { permission, enabled, requestPermission, sendTest } = useNotifications()
  const [toggling, setToggling] = useState(false)

  const unsupported = permission === 'unsupported'
  const denied = permission === 'denied'
  const granted = permission === 'granted'

  async function handleToggle() {
    if (!granted) {
      await requestPermission()
      return
    }
    setToggling(true)
    try {
      await fetch('/api/account/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ browserNotifEnabled: !enabled }),
      })
      window.location.reload()
    } finally {
      setToggling(false)
    }
  }

  return (
    <div className="mt-6 pt-6 border-t border-border">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Browser</p>

      {unsupported ? (
        <p className="text-sm text-muted-foreground">Browser notifications are not supported in this browser.</p>
      ) : denied ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <p className="text-sm text-foreground font-medium">Notifications blocked</p>
          <p className="text-xs text-muted-foreground mt-1">
            Your browser has blocked notifications for this site. To re-enable, click the lock icon in your address bar and allow notifications.
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground flex items-center gap-2">
              <Bell className="h-3.5 w-3.5" />
              Browser notifications
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {granted && enabled
                ? 'Get notified for interviews and timed tasks'
                : 'Notify for urgent reminders like interviews'}
            </p>
          </div>
          <button
            type="button"
            disabled={toggling}
            onClick={handleToggle}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-60 ${
              granted && enabled ? 'bg-primary' : 'bg-muted-foreground/30'
            }`}
            role="switch"
            aria-checked={granted && enabled}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
                granted && enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      )}

      {granted && enabled && (
        <button
          type="button"
          onClick={sendTest}
          className="mt-3 text-xs text-primary hover:underline"
        >
          Send test notification
        </button>
      )}
    </div>
  )
}
