'use client'

import { useState } from 'react'
import { MessageSquare, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react'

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

function FaqItem({ q, a }: { q: string; a: string }) {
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

export default function HelpClient() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await fetch('/api/help/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      })
      setSubmitted(true)
      setName(''); setEmail(''); setMessage('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 lg:p-8 max-w-[800px] mx-auto">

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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">Message</label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Describe your issue or share your feedback…"
                  className="w-full rounded-xl bg-background border border-border px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition disabled:opacity-60"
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
