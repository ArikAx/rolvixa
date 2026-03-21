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
      {status === 'loading' && <p className="text-sm text-slate-500">Verifying your email…</p>}
      {status === 'success' && (
        <>
          <p className="text-sm text-emerald-600 font-medium">{message}</p>
          <Link href="/login" className="btn-primary w-full justify-center">Sign in</Link>
        </>
      )}
      {status === 'error' && message === 'pending' && (
        <div className="space-y-3">
          <div className="text-3xl text-center">✉️</div>
          <p className="text-sm font-medium text-slate-800 text-center">Check your email</p>
          <p className="text-sm text-slate-500 text-center">
            A verification link was sent to your email address. Click it to activate your account.
          </p>
          <p className="text-xs text-slate-400 text-center">
            Can&apos;t find it? Check your spam folder.
          </p>
        </div>
      )}
      {status === 'error' && message !== 'pending' && (
        <>
          <p className="text-sm text-red-600">{message}</p>
          <Link href="/login" className="text-slate-500 hover:text-slate-800 text-sm">Back to sign in</Link>
        </>
      )}
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Email verification</h1>
        </div>
        <div className="card card-body">
          <Suspense fallback={<p className="text-sm text-center text-slate-500">Loading…</p>}>
            <VerifyContent />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
