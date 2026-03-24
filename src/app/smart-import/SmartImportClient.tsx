'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Zap, Save, X } from 'lucide-react'
import { CVVersion } from '@/types'
import type { ExtractedJobData, JobImportResult, JobSourceType } from '@/types'
import AppShell from '@/components/AppShell'
import AddApplicationForm from '@/components/AddApplicationForm'

const RESTRICTED_LABELS: Partial<Record<JobSourceType, string>> = {
  linkedin_manual: 'LinkedIn',
  glassdoor_manual: 'Glassdoor',
}

type ImportState =
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'review'; result: JobImportResult }
  | { step: 'manual_assist'; url: string; sourceType: JobSourceType }
  | { step: 'error'; message: string }
  | { step: 'apply'; data: Partial<ExtractedJobData> }

interface Props {
  cvs: CVVersion[]
  userName: string
}

export default function SmartImportClient({ cvs, userName }: Props) {
  const router = useRouter()
  const [jobUrl, setJobUrl] = useState('')
  const [pastedText, setPastedText] = useState('')
  const [textImporting, setTextImporting] = useState(false)
  const [state, setState] = useState<ImportState>({ step: 'idle' })

  function refresh() { router.refresh() }

  async function handleAnalyze() {
    if (!jobUrl.trim()) return
    setState({ step: 'loading' })
    try {
      const res = await fetch('/api/import/job-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: jobUrl.trim() }),
      })
      const data: JobImportResult & { error?: string } = await res.json()
      if (!res.ok) { setState({ step: 'error', message: data.error ?? 'Import failed' }); return }
      if (data.mode === 'manual_assist') { setState({ step: 'manual_assist', url: jobUrl.trim(), sourceType: data.sourceType }); return }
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
          url: state.step === 'manual_assist' ? state.url : jobUrl.trim() || undefined,
        }),
      })
      const data: JobImportResult & { error?: string } = await res.json()
      if (!res.ok) { setState({ step: 'error', message: data.error ?? 'Import failed' }); return }
      setState({ step: 'review', result: data })
    } catch {
      setState({ step: 'error', message: 'Something went wrong. Please try again.' })
    } finally {
      setTextImporting(false)
    }
  }

  function reset() { setState({ step: 'idle' }); setPastedText('') }

  const result = state.step === 'review' ? state.result : null

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Smart Import</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Paste a job link to extract details instantly</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">

          {/* Left column */}
          <div className="lg:w-[420px] shrink-0 space-y-5">

            {/* Job link */}
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h2 className="text-sm font-semibold text-foreground mb-4">Job Listing</h2>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Paste job link</label>
                <input
                  type="url"
                  placeholder="https://company.com/jobs/..."
                  value={jobUrl}
                  onChange={(e) => { setJobUrl(e.target.value); if (state.step === 'error') setState({ step: 'idle' }) }}
                  onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                  className="input-field"
                />
              </div>

              {/* Manual assist paste */}
              {(state.step === 'manual_assist') && (
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5">
                    <p className="text-xs font-medium text-amber-800 mb-1">
                      {RESTRICTED_LABELS[state.sourceType] ?? 'This platform'} restricts direct scraping
                    </p>
                    <p className="text-xs text-amber-700">Copy and paste the visible job description text below.</p>
                  </div>
                  <textarea
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    rows={6}
                    className="input-field resize-y text-sm"
                    placeholder="Paste the full job description here..."
                  />
                  <div className="flex gap-2 justify-end">
                    <button type="button" onClick={reset} className="rounded-xl border border-border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted transition">
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!pastedText.trim() || textImporting}
                      onClick={handleTextImport}
                      className="btn-primary text-sm px-4 py-1.5"
                    >
                      {textImporting ? 'Extracting…' : 'Extract from text'}
                    </button>
                  </div>
                </div>
              )}

              {/* Paste text fallback */}
              {(state.step === 'idle' || state.step === 'error') && (
                <details className="group mt-3">
                  <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground list-none flex items-center gap-1 transition select-none">
                    <svg className="h-3 w-3 transition group-open:rotate-90" viewBox="0 0 12 12" fill="currentColor"><path d="M4 2l4 4-4 4V2z"/></svg>
                    Or paste job description text instead
                  </summary>
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      rows={5}
                      className="input-field resize-y text-sm"
                      placeholder="Paste the job description here..."
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!pastedText.trim() || textImporting}
                        onClick={handleTextImport}
                        className="btn-primary text-sm px-4 py-1.5"
                      >
                        {textImporting ? 'Extracting…' : 'Extract from text'}
                      </button>
                    </div>
                  </div>
                </details>
              )}
            </div>

            {/* Error */}
            {state.step === 'error' && (
              <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 flex items-center justify-between">
                <p className="text-sm text-destructive">{state.message}</p>
                <button type="button" onClick={reset} className="ml-3 text-xs text-destructive/70 hover:text-destructive">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Analyze button */}
            {state.step !== 'manual_assist' && (
              <button
                onClick={handleAnalyze}
                disabled={!jobUrl.trim() || state.step === 'loading'}
                className={`w-full h-12 rounded-2xl font-semibold gap-2 flex items-center justify-center transition-all text-sm ${
                  jobUrl.trim() && state.step !== 'loading'
                    ? 'gradient-primary text-primary-foreground hover:opacity-90'
                    : 'bg-muted text-muted-foreground cursor-not-allowed'
                }`}
              >
                {state.step === 'loading' ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Analyzing…
                  </>
                ) : (
                  <><Zap className="h-4 w-4" /> Analyze Job</>
                )}
              </button>
            )}
          </div>

          {/* Right column */}
          <div className="flex-1 min-w-0">
            {state.step === 'apply' && state.data ? (
              <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
                <div className="p-5 border-b border-border flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">Save Application</h2>
                    <p className="text-xs text-muted-foreground mt-1">Review and fill in the details, then save</p>
                  </div>
                  <button onClick={reset} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                    ← Start over
                  </button>
                </div>
                <div className="p-5">
                  <AddApplicationForm
                    cvs={cvs}
                    onCreated={() => { reset(); setJobUrl(''); refresh() }}
                    prefill={state.data}
                  />
                </div>
              </div>
            ) : result ? (
              <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="text-base font-semibold text-foreground">Extracted Details</h2>
                  <p className="text-xs text-muted-foreground mt-1">Review the extracted information</p>
                </div>
                <div className="p-5 space-y-4">
                  {/* Job info */}
                  <div className="rounded-xl bg-muted/40 border border-border p-4">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Job Info</p>
                    <div className="grid sm:grid-cols-2 gap-3 text-sm">
                      {result.data.jobTitle && (
                        <div><span className="text-muted-foreground">Title: </span><span className="font-medium text-foreground">{result.data.jobTitle}</span></div>
                      )}
                      {result.data.companyName && (
                        <div><span className="text-muted-foreground">Company: </span><span className="font-medium text-foreground">{result.data.companyName}</span></div>
                      )}
                      {result.data.location && (
                        <div><span className="text-muted-foreground">Location: </span><span className="font-medium text-foreground">{result.data.location}</span></div>
                      )}
                      {result.data.workType && (
                        <div><span className="text-muted-foreground">Type: </span><span className="font-medium text-foreground">{result.data.workType}</span></div>
                      )}
                      {result.data.salary && (
                        <div><span className="text-muted-foreground">Salary: </span><span className="font-medium text-foreground">{result.data.salary}</span></div>
                      )}
                    </div>
                  </div>

                  {result.warnings && result.warnings.length > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                      <p className="text-xs text-amber-800">{result.warnings.join(' · ')}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <button onClick={reset} className="text-sm text-muted-foreground hover:text-foreground transition">
                      ← Try another link
                    </button>
                    <button
                      onClick={() => setState({ step: 'apply', data: result.data })}
                      className="flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
                    >
                      <Save className="h-4 w-4" /> Save as Application
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-card rounded-2xl border-2 border-dashed border-border shadow-card p-10 flex flex-col items-center justify-center gap-4 min-h-[360px]">
                <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center">
                  <Zap className="h-7 w-7 text-primary" />
                </div>
                <div className="text-center">
                  <p className="text-base font-semibold text-foreground">Ready to analyze</p>
                  <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                    Paste a job link on the left and click Analyze to extract the details automatically.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  )
}
