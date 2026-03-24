'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function VerifyContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setMessage('pending')
      return
    }

    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.message) {
          setStatus('success')
          setMessage(data.message)
        } else {
          setStatus('error')
          setMessage(data.error ?? 'Verification failed.')
        }
      })
      .catch(() => {
        setStatus('error')
        setMessage('Something went wrong.')
      })
  }, [token])

  return (
    <div className="text-center space-y-4">
      {status === 'loading' && <p className="text-sm text-muted-foreground">Verifying your email…</p>}
      {status === 'success' && (
        <>
          <p className="text-sm text-status-offer font-medium">{message}</p>
          <Link href="/login" className="btn-primary w-full justify-center">Sign in</Link>
        </>
      )}
      {status === 'error' && message === 'pending' && (
        <div className="space-y-3">
          <div className="text-3xl text-center">✉️</div>
          <p className="text-sm font-medium text-foreground text-center">Check your email</p>
          <p className="text-sm text-muted-foreground text-center">
            A verification link was sent to your email address. Click it to activate your account.
          </p>
          <p className="text-xs text-muted-foreground/60 text-center">
            Can&apos;t find it? Check your spam folder.
          </p>
        </div>
      )}
      {status === 'error' && message !== 'pending' && (
        <>
          <p className="text-sm text-destructive">{message}</p>
          <Link href="/login" className="text-muted-foreground hover:text-foreground text-sm transition">Back to sign in</Link>
        </>
      )}
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-8 text-2xl font-bold text-foreground">
        Apply<span className="text-gradient">Track</span>
      </Link>
      <div className="w-full max-w-[420px] bg-card rounded-3xl p-8 shadow-card-lg border border-border">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-foreground">Email verification</h1>
        </div>
        <Suspense fallback={<p className="text-sm text-center text-muted-foreground">Loading…</p>}>
          <VerifyContent />
        </Suspense>
      </div>
    </div>
  )
}
