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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Two-factor authentication</h1>
          <p className="mt-1 text-sm text-slate-500">
            {isRecovery ? 'Enter a recovery code' : 'Enter the code from your authenticator app'}
          </p>
        </div>

        <div className="card card-body">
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
              className="w-full text-center text-sm text-slate-500 hover:text-slate-800 transition"
            >
              {isRecovery ? '← Use authenticator code instead' : 'Use a recovery code instead'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
