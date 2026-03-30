'use client'

import { useState } from 'react'
import { MessageSquare, ChevronDown, ChevronUp, CheckCircle2, AlertCircle } from 'lucide-react'
import TurnstileWidget from '@/components/TurnstileWidget'

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

const SUBJECT_MAX = 120
const MESSAGE_MAX = 2000

const FAQS = [
  {
    q: 'How do I add a job application?',
    a: 'Go to the Applications page and click "Add Application". Fill in the company name, job title, and any other details. You can also attach a CV and set a status.',
  },
  {
    q: 'How do I upload a CV?',
    a: 'Go to the CVs page and click "Upload CV". Select a PDF file from your device. You can upload multiple CVs for different roles.',
  },
  {
    q: 'How do reminders work?',
    a: 'On any application detail page you can add a reminder with a due date and note. Reminders appear on the Reminders page, sorted by date. Overdue reminders are highlighted in red.',
  },
  {
    q: 'What does the Analytics page show?',
    a: 'Analytics shows your overall stats (total applications, interview rate, offer rate), a weekly activity chart, a status breakdown donut chart, and a response rate over time.',
  },
  {
    q: 'How do I enable two-factor authentication?',
    a: 'Go to Security Settings from the sidebar. Under "Two-factor authentication", click "Set up authenticator" and follow the steps to link your authenticator app.',
  },
  {
    q: 'Can I change my password?',
    a: 'Yes. Go to Security Settings and use the "Change password" section. Enter your current password and your new password twice.',
  },
]

function FaqItem({ q, a }: Readonly<{ q: string; a: string }>) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-border rounded-2xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-muted/40 transition"
        onClick={() => setOpen(v => !v)}
      >
        <span className="text-sm font-medium text-foreground">{q}</span>
        {open
          ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
          : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border bg-muted/20">
          <p className="pt-3">{a}</p>
        </div>
      )}
    </div>
  )
}

interface HelpClientProps {
  readonly userEmail: string
}

export default function HelpClient({ userEmail }: HelpClientProps) {
  const [email,          setEmail]          = useState(userEmail)
  const [subject,        setSubject]        = useState('')
  const [message,        setMessage]        = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileKey,   setTurnstileKey]   = useState(0)
  const [submitted,      setSubmitted]      = useState(false)
  const [loading,        setLoading]        = useState(false)
  const [error,          setError]          = useState<string | null>(null)

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (TURNSTILE_SITE_KEY && process.env.NODE_ENV === 'production' && !turnstileToken) {
      setError('Please complete the CAPTCHA verification.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          subject,
          message,
          turnstileToken: turnstileToken || (process.env.NODE_ENV !== 'production' ? 'dev-bypass' : ''),
          website: '',
        }),
      })

      const data = await res.json() as { error?: string; success?: boolean }

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.')
        setTurnstileToken('')
        setTurnstileKey(k => k + 1)
        return
      }

      setSubmitted(true)
      setSubject('')
      setMessage('')
      setTurnstileToken('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 lg:p-8 max-w-200 mx-auto">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Help &amp; Feedback</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Find answers or send us a message</p>
      </div>

      {/* FAQ */}
      <section className="mb-10">
        <h2 className="text-base font-semibold text-foreground mb-4">Frequently asked questions</h2>
        <div className="space-y-2">
          {FAQS.map((faq) => (
            <FaqItem key={faq.q} q={faq.q} a={faq.a} />
          ))}
        </div>
      </section>

      {/* Contact form */}
      <section>
        <div className="bg-card rounded-2xl border border-border p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shrink-0">
              <MessageSquare className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Send feedback</h2>
              <p className="text-xs text-muted-foreground">We read every message and reply within 24 hours</p>
            </div>
          </div>

          {submitted ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <p className="text-sm font-semibold text-foreground">Message sent!</p>
              <p className="text-sm text-muted-foreground">Thanks for reaching out. We&apos;ll get back to you soon.</p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-2 text-xs text-primary hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Email */}
              <div>
                <label htmlFor="fb_email" className="block text-xs font-medium text-foreground mb-1.5">Email</label>
                <input
                  id="fb_email"
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              {/* Subject */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="fb_subject" className="block text-xs font-medium text-foreground">Subject</label>
                  <span className={`text-xs ${subject.length > SUBJECT_MAX * 0.9 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                    {subject.length}/{SUBJECT_MAX}
                  </span>
                </div>
                <input
                  id="fb_subject"
                  type="text"
                  required
                  maxLength={SUBJECT_MAX}
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="What's this about?"
                  className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              {/* Message */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="fb_message" className="block text-xs font-medium text-foreground">Message</label>
                  <span className={`text-xs ${message.length > MESSAGE_MAX * 0.9 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                    {message.length}/{MESSAGE_MAX}
                  </span>
                </div>
                <textarea
                  id="fb_message"
                  required
                  rows={5}
                  maxLength={MESSAGE_MAX}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Describe your issue or share your feedback…"
                  className="w-full rounded-xl bg-background border border-border px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 resize-none transition"
                />
              </div>

              {/* Honeypot — visually hidden, bots fill it */}
              <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', overflow: 'hidden' }}>
                <input
                  id="feedback_website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {/* Cloudflare Turnstile — production only */}
              {TURNSTILE_SITE_KEY && process.env.NODE_ENV === 'production' && (
                <TurnstileWidget
                  siteKey={TURNSTILE_SITE_KEY}
                  onSuccess={setTurnstileToken}
                  onError={() => setTurnstileToken('')}
                  onExpire={() => setTurnstileToken('')}
                  resetKey={turnstileKey}
                />
              )}

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (!!TURNSTILE_SITE_KEY && process.env.NODE_ENV === 'production' && !turnstileToken)}
                className="rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}
