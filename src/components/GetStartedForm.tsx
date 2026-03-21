'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function GetStartedForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function validate(value: string) {
    if (!value.trim()) return 'Please enter your email address.'
    if (!EMAIL_RE.test(value.trim())) return 'Please enter a valid email address.'
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const validationError = validate(email)
    if (validationError) {
      setError(validationError)
      inputRef.current?.focus()
      return
    }

    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })

      if (!res.ok) throw new Error('Request failed')

      const { exists } = await res.json()
      const encoded = encodeURIComponent(email.trim())

      if (exists) {
        router.push(`/login?email=${encoded}`)
      } else {
        router.push(`/register?email=${encoded}`)
      }
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mt-10 flex max-w-xl flex-col gap-4 sm:flex-row">
        <div className="flex-1">
          <input
            ref={inputRef}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (error) setError(null)
            }}
            placeholder="you@example.com"
            autoComplete="email"
            disabled={loading}
            aria-invalid={!!error}
            className={[
              'h-16 w-full rounded-2xl border bg-white px-6 text-lg shadow-sm outline-none placeholder:text-slate-400 transition',
              error
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-slate-200 focus:border-violet-300',
              loading ? 'opacity-60 cursor-not-allowed' : '',
            ].join(' ')}
          />
          {error && (
            <p className="mt-2 text-sm text-rose-500">{error}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex h-16 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-500 px-9 text-lg font-semibold text-white shadow-md transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-75"
        >
          {loading ? (
            <>
              <Spinner />
              Checking…
            </>
          ) : (
            'Get Started'
          )}
        </button>
      </div>
    </form>
  )
}

function Spinner() {
  return (
    <svg
      className="h-5 w-5 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle
        className="opacity-25"
        cx="12" cy="12" r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  )
}
