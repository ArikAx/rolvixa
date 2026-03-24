'use client'

import { useEffect, useState } from 'react'
import { X, Star, CheckCircle2, AlertCircle, Lightbulb, Cpu, ExternalLink } from 'lucide-react'
import { CVVersion } from '@/types'

interface Feedback {
  score: number
  summary: string
  strengths: string[]
  weaknesses: string[]
  suggestions: string[]
  atsTips: string[]
}

interface Props {
  cv: CVVersion
  onClose: () => void
}

export default function CVFeedbackModal({ cv, onClose }: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [noKey, setNoKey] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function analyze() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/cvs/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cvId: cv.id }),
        })
        const data = await res.json()
        if (cancelled) return
        if (!res.ok) {
          if (data.error === 'NO_KEY') { setNoKey(true); return }
          setError(data.message ?? data.error ?? 'Something went wrong.')
          return
        }
        setFeedback(data)
      } catch {
        if (!cancelled) setError('Network error. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    analyze()
    return () => { cancelled = true }
  }, [cv.id])

  const scoreColor =
    !feedback ? '' :
    feedback.score >= 8 ? 'text-emerald-600' :
    feedback.score >= 5 ? 'text-amber-500' :
    'text-red-500'

  const scoreLabel =
    !feedback ? '' :
    feedback.score >= 8 ? 'Excellent' :
    feedback.score >= 6 ? 'Good' :
    feedback.score >= 4 ? 'Fair' :
    'Needs Work'

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-12">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-bold">AI CV Feedback</h2>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">
              Powered by Gemini
            </span>
          </div>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 transition">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="mb-5 text-sm font-medium text-slate-500">{cv.name}</p>

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center gap-4 py-16">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
              <p className="text-sm text-slate-500">Analyzing your CV with Gemini AI…</p>
            </div>
          )}

          {/* No key */}
          {noKey && !loading && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
              <Cpu className="mx-auto mb-3 h-8 w-8 text-amber-500" />
              <p className="font-semibold text-amber-800">No Gemini API key connected</p>
              <p className="mt-1 text-sm text-amber-700">
                Add your free key in Security Settings to enable AI feedback.
              </p>
              <a
                href="/account/security"
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 transition"
              >
                Go to Settings <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-semibold text-red-700">Analysis failed</p>
              <p className="mt-1 text-sm text-red-600">{error}</p>
              <button
                onClick={() => { setError(null); setLoading(true); setFeedback(null) }}
                className="mt-3 rounded-xl bg-red-100 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-200 transition"
              >
                Try again
              </button>
            </div>
          )}

          {/* Feedback */}
          {feedback && !loading && (
            <div className="space-y-5">

              {/* Score */}
              <div className="flex items-center gap-5 rounded-2xl border border-slate-100 bg-slate-50 p-5">
                <div className="flex flex-col items-center">
                  <span className={`text-5xl font-bold ${scoreColor}`}>{feedback.score}</span>
                  <span className="text-xs text-slate-400">/10</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Star className={`h-4 w-4 ${scoreColor}`} />
                    <span className={`font-semibold ${scoreColor}`}>{scoreLabel}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feedback.summary}</p>
                </div>
              </div>

              {/* Strengths */}
              <FeedbackSection
                icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                title="Strengths"
                items={feedback.strengths}
                itemClass="text-emerald-700"
                dotClass="bg-emerald-400"
              />

              {/* Weaknesses */}
              <FeedbackSection
                icon={<AlertCircle className="h-4 w-4 text-red-400" />}
                title="Weaknesses"
                items={feedback.weaknesses}
                itemClass="text-red-700"
                dotClass="bg-red-400"
              />

              {/* Suggestions */}
              <FeedbackSection
                icon={<Lightbulb className="h-4 w-4 text-amber-500" />}
                title="Suggestions"
                items={feedback.suggestions}
                itemClass="text-amber-700"
                dotClass="bg-amber-400"
              />

              {/* ATS Tips */}
              <FeedbackSection
                icon={<Cpu className="h-4 w-4 text-violet-500" />}
                title="ATS Optimization Tips"
                items={feedback.atsTips}
                itemClass="text-violet-700"
                dotClass="bg-violet-400"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FeedbackSection({
  icon, title, items, itemClass, dotClass,
}: {
  icon: React.ReactNode
  title: string
  items: string[]
  itemClass: string
  dotClass: string
}) {
  return (
    <div className="rounded-2xl border border-slate-100 p-4">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      </div>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
            <span className={`text-sm leading-relaxed ${itemClass}`}>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
