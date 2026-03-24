'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import PasswordInput from '@/components/auth/PasswordInput'
import PasswordStrength from '@/components/auth/PasswordStrength'

function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [name, setName] = useState('')
  const [email, setEmail] = useState(() => searchParams.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email: email.toLowerCase().trim(), password, confirmPassword }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.issues) {
          setError(data.issues[0]?.message ?? 'Validation failed.')
        } else {
          setError(data.error ?? 'Registration failed.')
        }
        return
      }

      setSuccess(true)
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
        <Link href="/" className="mb-8 text-2xl font-bold text-foreground">
          Apply<span className="text-gradient">Track</span>
        </Link>
        <div className="w-full max-w-[420px] bg-card rounded-3xl p-8 shadow-card-lg border border-border text-center space-y-4">
          <div className="text-4xl">✉️</div>
          <h2 className="text-lg font-semibold text-foreground">Check your email</h2>
          <p className="text-sm text-muted-foreground">
            If this email address isn&apos;t already registered, you&apos;ll receive a verification link shortly.
          </p>
          <Link href="/login" className="btn-primary w-full justify-center">
            Go to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-8 text-2xl font-bold text-foreground">
        Apply<span className="text-gradient">Track</span>
      </Link>
      <div className="w-full max-w-[420px] bg-card rounded-3xl p-8 shadow-card-lg border border-border">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Create account</h1>
          <p className="text-sm text-muted-foreground mt-2">Start tracking your job search today.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="form-label">Name</label>
            <input
              id="name" type="text" autoComplete="name" required
              value={name} onChange={(e) => setName(e.target.value)}
              className="input-field" placeholder="Jane Smith"
            />
          </div>

          <div>
            <label htmlFor="email" className="form-label">Email</label>
            <input
              id="email" type="email" autoComplete="email" required
              value={email} onChange={(e) => setEmail(e.target.value)}
              className="input-field" placeholder="you@example.com"
            />
          </div>

          <div>
            <PasswordInput
              id="password" label="Password" autoComplete="new-password" required
              value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
            <PasswordStrength password={password} />
            <p className="mt-1 text-xs text-muted-foreground">
              Use a passphrase — long and easy to remember is stronger than short and complex.
            </p>
          </div>

          <PasswordInput
            id="confirmPassword" label="Confirm password" autoComplete="new-password" required
            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat your password"
          />

          {error && <p className="form-error">{error}</p>}

          <button type="submit" disabled={loading || password.length < 8} className="btn-primary w-full justify-center">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </div>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  )
}
