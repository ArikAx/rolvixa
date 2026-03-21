'use client'

import { useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import PasswordInput from '@/components/auth/PasswordInput'
import PasswordStrength from '@/components/auth/PasswordStrength'

function ResetForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token') ?? ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  if (!token) {
    return <p className="text-sm text-red-600">Invalid reset link. Please request a new one.</p>
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong.')
        return
      }

      setSuccess(true)
      setTimeout(() => router.push('/login'), 2000)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="space-y-2 text-center">
        <p className="text-sm text-emerald-600 font-medium">Password updated. Redirecting to sign in…</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <PasswordInput
          id="password" label="New password" autoComplete="new-password" required
          value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 12 characters"
        />
        <PasswordStrength password={password} />
      </div>
      <PasswordInput
        id="confirmPassword" label="Confirm new password" autoComplete="new-password" required
        value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
        placeholder="Repeat your password"
      />
      {error && <p className="form-error">{error}</p>}
      <button type="submit" disabled={loading || password.length < 12} className="btn-primary w-full justify-center">
        {loading ? 'Updating…' : 'Set new password'}
      </button>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Set new password</h1>
        </div>
        <div className="card card-body">
          <Suspense fallback={null}>
            <ResetForm />
          </Suspense>
        </div>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-slate-500 hover:text-slate-800">Back to sign in</Link>
        </p>
      </div>
    </div>
  )
}
