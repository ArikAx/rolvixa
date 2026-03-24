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
        <p className="text-sm text-status-offer font-medium">Password updated. Redirecting to sign in…</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <PasswordInput
          id="password" label="New password" autoComplete="new-password" required
          value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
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
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-8 text-2xl font-bold text-foreground">
        Apply<span className="text-gradient">Track</span>
      </Link>
      <div className="w-full max-w-[420px] bg-card rounded-3xl p-8 shadow-card-lg border border-border">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Set new password</h1>
          <p className="text-sm text-muted-foreground mt-2">Choose a strong password for your account.</p>
        </div>
        <Suspense fallback={null}>
          <ResetForm />
        </Suspense>
      </div>
      <p className="mt-5 text-center text-sm">
        <Link href="/login" className="text-muted-foreground hover:text-foreground transition">Back to sign in</Link>
      </p>
    </div>
  )
}
