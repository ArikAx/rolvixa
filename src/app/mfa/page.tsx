'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'

export default function MfaPage() {
  const { update } = useSession()

  const [code, setCode] = useState('')
  const [isRecovery, setIsRecovery] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), isRecovery }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Invalid code.')
        return
      }

      // Update session JWT to mark MFA as verified, then hard-navigate
      // so the proxy reads the new cookie instead of the cached one
      await update({ mfaVerified: true })
      window.location.href = '/'
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-2xl font-bold text-foreground">
        Apply<span className="text-gradient">Track</span>
      </div>
      <div className="w-full max-w-[420px] bg-card rounded-3xl p-8 shadow-card-lg border border-border">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Two-factor authentication</h1>
          <p className="text-sm text-muted-foreground mt-2">
            {isRecovery ? 'Enter a recovery code' : 'Enter the code from your authenticator app'}
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="code" className="form-label">
              {isRecovery ? 'Recovery code' : 'Authenticator code'}
            </label>
            <input
              id="code"
              type="text"
              inputMode={isRecovery ? 'text' : 'numeric'}
              autoComplete="one-time-code"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input-field tracking-widest text-center text-lg"
              placeholder={isRecovery ? 'XXXX-XXXX-XXXX' : '000000'}
              maxLength={isRecovery ? 14 : 6}
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? 'Verifying…' : 'Verify'}
          </button>

          <button
            type="button"
            onClick={() => { setIsRecovery((v) => !v); setCode(''); setError(null) }}
            className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition"
          >
            {isRecovery ? '← Use authenticator code instead' : 'Use a recovery code instead'}
          </button>
        </form>
      </div>
    </div>
  )
}
