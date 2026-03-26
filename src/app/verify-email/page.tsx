'use client'

import { useEffect, useState, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

const COOLDOWN_SECONDS = 60

function ResendButton({ email }: { readonly email?: string }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startCooldown = () => {
    setCooldown(COOLDOWN_SECONDS)
    timerRef.current = setInterval(() => {
      setCooldown((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current!)
          return 0
        }
        return s - 1
      })
    }, 1000)
  }

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  let buttonLabel = 'Resend verification email'
  if (status === 'loading') buttonLabel = 'Sending…'
  else if (cooldown > 0) buttonLabel = `Resend in ${cooldown}s`

  const handleResend = async () => {
    setStatus('loading')
    try {
      await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      setStatus('sent')
      startCooldown()
    } catch {
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div className="text-center space-y-2">
        <p className="text-sm text-status-offer font-medium">Verification email sent.</p>
        {cooldown > 0 && (
          <p className="text-xs text-muted-foreground">Resend again in {cooldown}s</p>
        )}
      </div>
    )
  }

  return (
    <div className="text-center space-y-2">
      {status === 'error' && (
        <p className="text-xs text-destructive">Something went wrong. Try again.</p>
      )}
      <button
        onClick={handleResend}
        disabled={status === 'loading' || cooldown > 0}
        className="text-sm text-primary hover:text-primary/80 underline underline-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
      >
        {buttonLabel}
      </button>
    </div>
  )
}

function VerifyContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const emailParam = searchParams.get('email') ?? undefined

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
        <div className="space-y-4">
          <div className="text-4xl">✉️</div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-foreground">Verify your email</p>
            <p className="text-sm text-muted-foreground">
              We sent a verification link to your email address.<br />Click it to activate your account.
            </p>
          </div>
          <p className="text-xs text-muted-foreground/60">
            Can&apos;t find it? Check your spam folder.
          </p>
          <div className="pt-1">
            <ResendButton email={emailParam} />
          </div>
        </div>
      )}

      {status === 'error' && message !== 'pending' && (
        <div className="space-y-3">
          <p className="text-sm text-destructive">{message}</p>
          <ResendButton email={emailParam} />
          <Link href="/login" className="block text-muted-foreground hover:text-foreground text-sm transition">
            Back to sign in
          </Link>
        </div>
      )}
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="mb-8 text-2xl font-bold text-foreground">
        Rol<span className="text-gradient">vixa</span>
      </Link>
      <div className="w-full max-w-105 bg-card rounded-3xl p-8 shadow-card-lg border border-border">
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
