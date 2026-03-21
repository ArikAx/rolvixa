'use client'

import { useState } from 'react'
import type { ExtractedJobData, JobSourceType } from '@/types'
import { WORK_TYPES } from '@/types'

interface JobImportReviewProps {
  data: Partial<ExtractedJobData>
  mode: 'auto' | 'manual_assist'
  sourceType: JobSourceType
  warnings: string[]
  onApply: (data: Partial<ExtractedJobData>) => void
  onDiscard: () => void
}

const SOURCE_LABELS: Record<JobSourceType, string> = {
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  ashby: 'Ashby',
  workday: 'Workday',
  company_site: 'Company site',
  linkedin_manual: 'LinkedIn',
  glassdoor_manual: 'Glassdoor',
  unknown: 'Unknown',
}

const CONFIDENCE_CONFIG = {
  high: { label: 'High confidence', cls: 'bg-emerald-100 text-emerald-700' },
  medium: { label: 'Medium confidence', cls: 'bg-amber-100 text-amber-700' },
  low: { label: 'Low confidence', cls: 'bg-red-100 text-red-700' },
}

export default function JobImportReview({
  data,
  mode,
  sourceType,
  warnings,
  onApply,
  onDiscard,
}: JobImportReviewProps) {
  const [form, setForm] = useState({
    jobTitle: data.jobTitle ?? '',
    companyName: data.companyName ?? '',
    location: data.location ?? '',
    workType: data.workType ?? '',
    salary: data.salary ?? '',
    description: data.description ?? '',
    notes: data.notes ?? '',
  })

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleApply() {
    onApply({
      ...data,
      jobTitle: form.jobTitle || null,
      companyName: form.companyName || null,
      location: form.location || null,
      workType: form.workType || null,
      salary: form.salary || null,
      description: form.description || null,
      notes: form.notes || null,
    })
  }

  const confidence = data.extractionConfidence
  const confConfig = confidence ? CONFIDENCE_CONFIG[confidence] : null

  return (
    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-4 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            <svg className="h-3 w-3" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm3.5 6.5h-7a.5.5 0 0 1 0-1h7a.5.5 0 0 1 0 1z" />
            </svg>
            {mode === 'manual_assist' ? 'Manual assist' : `Imported from ${SOURCE_LABELS[sourceType]}`}
          </span>
          {confConfig && mode === 'auto' && (
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${confConfig.cls}`}>
              {confConfig.label}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onDiscard}
          className="text-slate-400 hover:text-slate-600 transition text-xs shrink-0"
        >
          Discard
        </button>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 space-y-0.5">
          {warnings.map((w, i) => (
            <p key={i} className="text-xs text-amber-700">{w}</p>
          ))}
        </div>
      )}

      <p className="text-xs text-indigo-600 font-medium">
        Review and edit the extracted data below. Nothing is saved until you click Apply.
      </p>

      {/* Fields */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="form-label text-xs">Job Title</label>
          <input
            type="text"
            value={form.jobTitle}
            onChange={(e) => set('jobTitle', e.target.value)}
            className="input-field text-sm"
            placeholder="e.g. Senior Frontend Engineer"
          />
        </div>
        <div>
          <label className="form-label text-xs">Company</label>
          <input
            type="text"
            value={form.companyName}
            onChange={(e) => set('companyName', e.target.value)}
            className="input-field text-sm"
            placeholder="e.g. Acme Corp"
          />
        </div>
        <div>
          <label className="form-label text-xs">Location</label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => set('location', e.target.value)}
            className="input-field text-sm"
            placeholder="e.g. Tel Aviv, Israel"
          />
        </div>
        <div>
          <label className="form-label text-xs">Work Type</label>
          <select
            value={form.workType}
            onChange={(e) => set('workType', e.target.value)}
            className="input-field text-sm"
          >
            <option value="">Select…</option>
            {WORK_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        {form.salary && (
          <div className="sm:col-span-2">
            <label className="form-label text-xs">Salary (extracted)</label>
            <input
              type="text"
              value={form.salary}
              onChange={(e) => set('salary', e.target.value)}
              className="input-field text-sm"
            />
          </div>
        )}
      </div>

      {form.description && (
        <div>
          <label className="form-label text-xs">Job Description (will be added to Notes)</label>
          <textarea
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            rows={4}
            className="input-field text-sm resize-y"
          />
        </div>
      )}

      {data.skills && data.skills.length > 0 && (
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1.5">Detected skills</p>
          <div className="flex flex-wrap gap-1.5">
            {data.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-xs text-slate-600"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 justify-end pt-1">
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="btn-primary text-sm px-3 py-1.5"
        >
          Apply to form
        </button>
      </div>
    </div>
  )
}
