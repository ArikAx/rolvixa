'use client'

import { useEffect, useState } from 'react'
import { Application, CVVersion, WORK_TYPES, STATUS_OPTIONS } from '@/types'

interface EditApplicationModalProps {
  application: Application | null
  cvs: CVVersion[]
  onClose: () => void
  onSaved: (updated: Application) => void
}

interface FieldError {
  [key: string]: string
}

export default function EditApplicationModal({
  application,
  cvs,
  onClose,
  onSaved,
}: EditApplicationModalProps) {
  const [form, setForm] = useState({
    companyName: '',
    jobTitle: '',
    workType: '',
    cvId: '',
    applicationDate: '',
    status: 'APPLIED',
    jobLink: '',
    contactName: '',
    contactEmail: '',
    location: '',
    notes: '',
  })
  const [errors, setErrors] = useState<FieldError>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (application) {
      setForm({
        companyName: application.companyName,
        jobTitle: application.jobTitle,
        workType: application.workType,
        cvId: application.cvId ?? '',
        applicationDate: application.applicationDate
          ? String(application.applicationDate).slice(0, 10)
          : '',
        status: application.status,
        jobLink: application.jobLink ?? '',
        contactName: application.contactName ?? '',
        contactEmail: application.contactEmail ?? '',
        location: application.location ?? '',
        notes: application.notes ?? '',
      })
      setErrors({})
      setServerError('')
    }
  }, [application])

  if (!application) return null

  function set(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => { const n = { ...prev }; delete n[field]; return n })
  }

  function validate(): boolean {
    const e: FieldError = {}
    if (!form.companyName.trim()) e.companyName = 'Company name is required'
    if (!form.jobTitle.trim()) e.jobTitle = 'Job title is required'
    if (!form.workType) e.workType = 'Work type is required'
    if (form.jobLink && !/^https?:\/\/.+/.test(form.jobLink)) {
      e.jobLink = 'Must be a valid URL'
    }
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      e.contactEmail = 'Must be a valid email'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate() || !application) return

    setSubmitting(true)
    setServerError('')

    try {
      const res = await fetch(`/api/applications/${application.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: form.companyName.trim(),
          jobTitle: form.jobTitle.trim(),
          workType: form.workType,
          cvId: form.cvId || undefined,
          applicationDate: form.applicationDate || undefined,
          status: form.status,
          jobLink: form.jobLink.trim() || undefined,
          contactName: form.contactName.trim() || undefined,
          contactEmail: form.contactEmail.trim() || undefined,
          location: form.location.trim() || null,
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
          setServerError(data.error ?? 'Failed to update application')
        }
        return
      }

      onSaved(data as Application)
      onClose()
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputCls = (field: string) =>
    `input-field ${errors[field] ? 'border-red-400 focus:ring-red-300' : ''}`

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-card-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-foreground">Edit Application</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {serverError && (
            <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive border border-destructive/20">
              {serverError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="form-label">
                Company <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => set('companyName', e.target.value)}
                className={inputCls('companyName')}
              />
              {errors.companyName && <p className="form-error">{errors.companyName}</p>}
            </div>

            <div>
              <label className="form-label">
                Job Title <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={form.jobTitle}
                onChange={(e) => set('jobTitle', e.target.value)}
                className={inputCls('jobTitle')}
              />
              {errors.jobTitle && <p className="form-error">{errors.jobTitle}</p>}
            </div>

            <div>
              <label className="form-label">
                Work Type <span className="text-destructive">*</span>
              </label>
              <select
                value={form.workType}
                onChange={(e) => set('workType', e.target.value)}
                className={inputCls('workType')}
              >
                <option value="">Select…</option>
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
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="form-label">Job Link</label>
              {form.jobLink && !errors.jobLink && (
                <a
                  href={form.jobLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mb-1 text-xs font-medium text-primary hover:opacity-80 hover:underline"
                >
                  Open ↗
                </a>
              )}
            </div>
            <input
              type="url"
              value={form.jobLink}
              onChange={(e) => set('jobLink', e.target.value)}
              placeholder="https://"
              className={inputCls('jobLink')}
            />
            {errors.jobLink && <p className="form-error">{errors.jobLink}</p>}
          </div>

          <div>
            <label className="form-label">Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              placeholder="e.g. Berlin, Germany"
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
                className="input-field"
              />
            </div>

            <div>
              <label className="form-label">Contact Email</label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => set('contactEmail', e.target.value)}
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
              rows={3}
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
