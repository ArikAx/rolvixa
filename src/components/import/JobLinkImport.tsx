'use client'

import { useState } from 'react'
import type { ExtractedJobData, JobImportResult, JobSourceType } from '@/types'
import JobImportReview from './JobImportReview'

interface JobLinkImportProps {
  onApply: (data: Partial<ExtractedJobData>) => void
}

type ImportState =
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'review'; result: JobImportResult }
  | { step: 'manual_assist'; url: string; sourceType: JobSourceType }
  | { step: 'error'; message: string }

const RESTRICTED_LABELS: Partial<Record<JobSourceType, string>> = {
  linkedin_manual: 'LinkedIn',
  glassdoor_manual: 'Glassdoor',
}

export default function JobLinkImport({ onApply }: JobLinkImportProps) {
  const [url, setUrl] = useState('')
  const [state, setState] = useState<ImportState>({ step: 'idle' })
  const [pastedText, setPastedText] = useState('')
  const [textImporting, setTextImporting] = useState(false)

  async function handleImport() {
    if (!url.trim()) return
    setState({ step: 'loading' })

    try {
      const res = await fetch('/api/import/job-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })
      const data: JobImportResult & { error?: string } = await res.json()

      if (!res.ok) {
        setState({ step: 'error', message: data.error ?? 'Import failed' })
        return
      }

      if (data.mode === 'manual_assist') {
        setState({ step: 'manual_assist', url: url.trim(), sourceType: data.sourceType })
        return
      }

      setState({ step: 'review', result: data })
    } catch {
      setState({ step: 'error', message: 'Something went wrong. Please try again.' })
    }
  }

  async function handleTextImport() {
    if (!pastedText.trim()) return
    setTextImporting(true)

    try {
      const res = await fetch('/api/import/job-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: pastedText.trim(),
          url: state.step === 'manual_assist' ? state.url : url.trim() || undefined,
        }),
      })
      const data: JobImportResult & { error?: string } = await res.json()

      if (!res.ok) {
        setState({ step: 'error', message: data.error ?? 'Import failed' })
        return
      }

      setState({ step: 'review', result: data })
    } catch {
      setState({ step: 'error', message: 'Something went wrong. Please try again.' })
    } finally {
      setTextImporting(false)
    }
  }

  function reset() {
    setState({ step: 'idle' })
    setPastedText('')
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <svg className="h-4 w-4 text-indigo-500 shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 01-2.828-2.828l3-3z" clipRule="evenodd" />
        </svg>
        <span className="text-sm font-medium text-slate-700">Smart Import from job link</span>
        <span className="ml-auto text-xs text-slate-400">optional</span>
      </div>

      {/* URL input row */}
      {state.step !== 'review' && state.step !== 'manual_assist' && (
        <div className="flex gap-2">
          <input
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              if (state.step === 'error') setState({ step: 'idle' })
            }}
            placeholder="https://jobs.lever.co/... or any job page URL"
            className="input-field text-sm flex-1"
            onKeyDown={(e) => e.key === 'Enter' && handleImport()}
          />
          <button
            type="button"
            disabled={!url.trim() || state.step === 'loading'}
            onClick={handleImport}
            className="btn-primary text-sm px-3 py-2 shrink-0"
          >
            {state.step === 'loading' ? (
              <span className="flex items-center gap-1.5">
                <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Importing…
              </span>
            ) : 'Import'}
          </button>
        </div>
      )}

      {/* Error state */}
      {state.step === 'error' && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 flex items-center justify-between">
          <p className="text-xs text-red-700">{state.message}</p>
          <button type="button" onClick={reset} className="text-xs text-red-500 hover:text-red-700 ml-2">Try again</button>
        </div>
      )}

      {/* Manual assist mode for restricted platforms */}
      {state.step === 'manual_assist' && (
        <div className="space-y-3">
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5">
            <p className="text-xs font-medium text-amber-800 mb-1">
              {RESTRICTED_LABELS[state.sourceType] ?? 'This platform'} does not allow direct scraping
            </p>
            <p className="text-xs text-amber-700">
              Copy and paste the visible job description text below. The app will extract the fields from it.
            </p>
          </div>

          <div>
            <label className="form-label text-xs">Paste job description</label>
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={6}
              className="input-field text-sm resize-y"
              placeholder="Paste the full job description here..."
            />
          </div>

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={reset} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 transition">
              Cancel
            </button>
            <button
              type="button"
              disabled={!pastedText.trim() || textImporting}
              onClick={handleTextImport}
              className="btn-primary text-sm px-3 py-1.5"
            >
              {textImporting ? 'Extracting…' : 'Extract from text'}
            </button>
          </div>
        </div>
      )}

      {/* Review panel */}
      {state.step === 'review' && (
        <>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">URL: <span className="font-mono text-slate-700">{url || state.result.data.jobLink}</span></span>
            <button type="button" onClick={reset} className="text-xs text-slate-400 hover:text-slate-600">← Change link</button>
          </div>
          <JobImportReview
            data={state.result.data}
            mode={state.result.mode}
            sourceType={state.result.sourceType}
            warnings={state.result.warnings}
            onApply={(applied) => {
              onApply(applied)
              reset()
            }}
            onDiscard={reset}
          />
        </>
      )}

      {/* Paste text fallback for non-restricted sources */}
      {(state.step === 'idle' || state.step === 'error') && (
        <details className="group">
          <summary className="cursor-pointer text-xs text-slate-400 hover:text-slate-600 select-none transition list-none flex items-center gap-1">
            <svg className="h-3 w-3 transition group-open:rotate-90" viewBox="0 0 12 12" fill="currentColor">
              <path d="M4 2l4 4-4 4V2z"/>
            </svg>
            Or paste job description text instead
          </summary>
          <div className="mt-2 space-y-2">
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={4}
              className="input-field text-sm resize-y"
              placeholder="Paste the job description here to extract fields..."
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!pastedText.trim() || textImporting}
                onClick={handleTextImport}
                className="btn-primary text-sm px-3 py-1.5"
              >
                {textImporting ? 'Extracting…' : 'Extract from text'}
              </button>
            </div>
          </div>
        </details>
      )}
    </div>
  )
}
