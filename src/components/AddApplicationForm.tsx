'use client'

import { useState } from 'react'
import { CVVersion, WORK_TYPES, STATUS_OPTIONS } from '@/types'
import type { ExtractedJobData } from '@/types'

const STATUS_LABELS: Record<string, string> = {
  NEW: 'New',
  APPLIED: 'Applied',
  HR: 'HR Screen',
  INTERVIEW: 'Interview',
  TASK: 'Task',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
  ACCEPTED: 'Accepted',
  GHOSTED: 'Ghosted',
  OTHER: 'Other',
}

interface AddApplicationFormProps {
  cvs: CVVersion[]
  onCreated: () => void
  prefill?: Partial<ExtractedJobData>
}

interface FieldError {
  [key: string]: string
}

function buildInitialNotes(data: Partial<ExtractedJobData>): string {
  const parts: string[] = []
  if (data.location) parts.push(`Location: ${data.location}`)
  if (data.salary) parts.push(`Salary: ${data.salary}`)
  if (data.description) parts.push(`\n--- Job Description ---\n${data.description.slice(0, 2000)}`)
  return parts.join('\n')
}

export default function AddApplicationForm({ cvs, onCreated, prefill }: AddApplicationFormProps) {
  const [form, setForm] = useState({
    companyName: prefill?.companyName ?? '',
    jobTitle: prefill?.jobTitle ?? '',
    workType: prefill?.workType ?? '',
    cvId: '',
    applicationDate: '',
    status: 'NEW',
    customStatus: '',
    jobLink: prefill?.jobLink ?? '',
    contactName: '',
    contactEmail: '',
    location: prefill?.location ?? '',
    notes: prefill ? buildInitialNotes(prefill) : '',
  })
  const [errors, setErrors] = useState<FieldError>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => { const n = { ...prev }; delete n[field]; return n })
  }

  /** Apply extracted job data from Smart Import */
  function applyImport(data: Partial<ExtractedJobData>) {
    setForm((prev) => ({
      ...prev,
      companyName: data.companyName ?? prev.companyName,
      jobTitle: data.jobTitle ?? prev.jobTitle,
      workType: data.workType ?? prev.workType,
      jobLink: data.jobLink ?? prev.jobLink,
      notes: buildNotes(prev.notes, data),
    }))
    // Clear field errors that were just filled
    setErrors((prev) => {
      const n = { ...prev }
      if (data.companyName) delete n.companyName
      if (data.jobTitle) delete n.jobTitle
      if (data.workType) delete n.workType
      return n
    })
  }

  function buildNotes(existing: string, data: Partial<ExtractedJobData>): string {
    const parts: string[] = []
    if (existing.trim()) parts.push(existing.trim())
    if (data.location) parts.push(`Location: ${data.location}`)
    if (data.salary) parts.push(`Salary: ${data.salary}`)
    if (data.description) parts.push(`\n--- Job Description ---\n${data.description.slice(0, 2000)}`)
    return parts.join('\n')
  }

  function validate(): boolean {
    const e: FieldError = {}
    if (!form.companyName.trim()) e.companyName = 'Company name is required'
    if (!form.jobTitle.trim()) e.jobTitle = 'Job title is required'
    if (!form.workType) e.workType = 'Work type is required'
    if (form.jobLink && !/^https?:\/\/.+/.test(form.jobLink)) {
      e.jobLink = 'Must be a valid URL (starting with http:// or https://)'
    }
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      e.contactEmail = 'Must be a valid email address'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setServerError('')

    try {
      const resolvedStatus =
        form.status === 'CUSTOM'
          ? form.customStatus.trim() || 'OTHER'
          : form.status

      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          jobTitle: form.jobTitle.trim(),
          workType: form.workType,
          cvId: form.cvId || undefined,
          applicationDate: form.applicationDate || undefined,
          status: resolvedStatus,
          jobLink: form.jobLink.trim() || undefined,
          contactName: form.contactName.trim() || undefined,
          contactEmail: form.contactEmail.trim() || undefined,
          location: form.location.trim() || undefined,
          notes: form.notes.trim() || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.issues) {
          const fe: FieldError = {}
          for (const issue of data.issues) {
            const path = issue.path?.[0] as string
            if (path) fe[path] = issue.message
          }
          setErrors(fe)
        } else {
          setServerError(data.error ?? 'Failed to create application')
        }
        return
      }

      setForm({
        companyName: '', jobTitle: '', workType: '', cvId: '',
        applicationDate: '', status: 'NEW', customStatus: '', jobLink: '',
        contactName: '', contactEmail: '', location: '', notes: '',
      })
      setErrors({})
      onCreated()
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputCls = (field: string) =>
    `input-field ${errors[field] ? 'border-red-400 focus:ring-red-300' : ''}`

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-200">
          {serverError}
        </div>
      )}

      {/* Smart Import widget — temporarily hidden */}
      {/* <JobLinkImport onApply={applyImport} /> */}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="form-label">
            Company <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.companyName}
            onChange={(e) => set('companyName', e.target.value)}
            placeholder="Acme Corp"
            className={inputCls('companyName')}
          />
          {errors.companyName && <p className="form-error">{errors.companyName}</p>}
        </div>

        <div>
          <label className="form-label">
            Job Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.jobTitle}
            onChange={(e) => set('jobTitle', e.target.value)}
            placeholder="Senior Frontend Engineer"
            className={inputCls('jobTitle')}
          />
          {errors.jobTitle && <p className="form-error">{errors.jobTitle}</p>}
        </div>

        <div>
          <label className="form-label">
            Work Type <span className="text-red-500">*</span>
          </label>
          <select
            value={form.workType}
            onChange={(e) => set('workType', e.target.value)}
            className={inputCls('workType')}
          >
            <option value="">Select work type…</option>
            {WORK_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {errors.workType && <p className="form-error">{errors.workType}</p>}
        </div>

        <div>
          <label className="form-label">CV Version</label>
          <select
            value={form.cvId}
            onChange={(e) => set('cvId', e.target.value)}
            className="input-field"
          >
            <option value="">No CV attached</option>
            {cvs.map((cv) => (
              <option key={cv.id} value={cv.id}>
                {cv.name}{cv.targetRole ? ` — ${cv.targetRole}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">Application Date</label>
          <input
            type="date"
            value={form.applicationDate}
            onChange={(e) => set('applicationDate', e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="form-label">Status</label>
          <select
            value={form.status}
            onChange={(e) => set('status', e.target.value)}
            className="input-field"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s] ?? s}</option>
            ))}
            <option value="CUSTOM">Custom…</option>
          </select>
          {form.status === 'CUSTOM' && (
            <input
              type="text"
              value={form.customStatus}
              onChange={(e) => set('customStatus', e.target.value)}
              placeholder="Enter custom status…"
              maxLength={100}
              className="input-field mt-2"
              autoFocus
            />
          )}
        </div>
      </div>

      <div>
        <label className="form-label">Job Link</label>
        <input
          type="url"
          value={form.jobLink}
          onChange={(e) => set('jobLink', e.target.value)}
          placeholder="https://example.com/jobs/123"
          className={inputCls('jobLink')}
        />
        {errors.jobLink && <p className="form-error">{errors.jobLink}</p>}
      </div>

      <div>
        <label className="form-label">Location</label>
        <input
          type="text"
          value={form.location}
          onChange={(e) => set('location', e.target.value || '')}
          placeholder="e.g. תל אביב, אלנבי 10 "
          className="input-field"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="form-label">Contact Name</label>
          <input
            type="text"
            value={form.contactName}
            onChange={(e) => set('contactName', e.target.value)}
            placeholder="Jane Smith"
            className="input-field"
          />
        </div>

        <div>
          <label className="form-label">Contact Email</label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => set('contactEmail', e.target.value)}
            placeholder="jane@acme.com"
            className={inputCls('contactEmail')}
          />
          {errors.contactEmail && <p className="form-error">{errors.contactEmail}</p>}
        </div>
      </div>

      <div>
        <label className="form-label">Notes</label>
        <textarea
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder="Any additional notes..."
          rows={3}
          className="input-field resize-none"
        />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Adding…' : 'Add Application'}
        </button>
      </div>
    </form>
  )
}
