'use client'

import { useState } from 'react'
import CVUploadField from './CVUploadField'
import CVImportReview from './import/CVImportReview'
import type { CVImportResult, CVVersion } from '@/types'

interface UploadedFile {
  fileUrl: string
  originalFileName: string
  mimeType: string
  fileSize: number
  thumbnailUrl?: string
}

interface AddCVFormProps {
  onCreated: (cv: CVVersion) => void
}

interface FieldError {
  [key: string]: string
}

type ExtractState =
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'review'; result: CVImportResult }
  | { step: 'error'; message: string }

export default function AddCVForm({ onCreated }: AddCVFormProps) {
  const [name, setName] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [notes, setNotes] = useState('')
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<FieldError>({})
  const [serverError, setServerError] = useState('')
  const [extractState, setExtractState] = useState<ExtractState>({ step: 'idle' })

  function validate(): boolean {
    const e: FieldError = {}
    if (!name.trim()) e.name = 'CV name is required'
    if (!uploadedFile) e.file = 'Please upload a PDF file'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleExtract() {
    if (!uploadedFile) return
    setExtractState({ step: 'loading' })
    try {
      const res = await fetch('/api/import/cv-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileUrl: uploadedFile.fileUrl }),
      })
      const data: CVImportResult & { error?: string } = await res.json()
      if (!res.ok) {
        setExtractState({ step: 'error', message: data.error ?? 'Extraction failed' })
        return
      }
      setExtractState({ step: 'review', result: data })
    } catch {
      setExtractState({ step: 'error', message: 'Something went wrong during extraction.' })
    }
  }

  function applyExtracted(fields: { name: string; targetRole: string; notes: string }) {
    if (fields.name && !name) setName(fields.name)
    if (fields.targetRole && !targetRole) setTargetRole(fields.targetRole)
    if (fields.notes && !notes) setNotes(fields.notes)
    setExtractState({ step: 'idle' })
  }

  function handleFileUpload(file: UploadedFile) {
    setUploadedFile(file)
    setExtractState({ step: 'idle' })
    if (errors.file) setErrors((prev) => { const n = { ...prev }; delete n.file; return n })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    setServerError('')

    try {
      const res = await fetch('/api/cvs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          targetRole: targetRole.trim() || undefined,
          notes: notes.trim() || undefined,
          ...uploadedFile,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (data.issues) {
          const fieldErrors: FieldError = {}
          for (const issue of data.issues) {
            const path = issue.path?.[0] as string
            if (path) fieldErrors[path] = issue.message
          }
          setErrors(fieldErrors)
        } else {
          setServerError(data.error ?? 'Failed to save CV')
        }
        return
      }

      setName('')
      setTargetRole('')
      setNotes('')
      setUploadedFile(null)
      setErrors({})
      setExtractState({ step: 'idle' })
      onCreated(data as CVVersion)
    } catch {
      setServerError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {serverError && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-200">
          {serverError}
        </div>
      )}

      {/* PDF Upload */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          PDF File <span className="text-red-500">*</span>
        </label>
        <CVUploadField
          uploaded={uploadedFile}
          onUpload={handleFileUpload}
          onClear={() => {
            setUploadedFile(null)
            setExtractState({ step: 'idle' })
          }}
        />
        {errors.file && <p className="mt-1 text-xs text-red-600">{errors.file}</p>}
      </div>

      {/* Extract button — shown after upload */}
      {uploadedFile && extractState.step === 'idle' && (
        <button
          type="button"
          onClick={handleExtract}
          className="inline-flex items-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 transition"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
          </svg>
          Extract info from CV
        </button>
      )}

      {/* Loading spinner */}
      {extractState.step === 'loading' && (
        <div className="flex items-center gap-2 text-sm text-indigo-600 py-1">
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Extracting CV information…
        </div>
      )}

      {/* Extract error */}
      {extractState.step === 'error' && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 flex items-center justify-between">
          <p className="text-xs text-red-700">{extractState.message}</p>
          <button type="button" onClick={() => setExtractState({ step: 'idle' })} className="text-xs text-red-500 hover:text-red-700 ml-2">Dismiss</button>
        </div>
      )}

      {/* CV Review panel */}
      {extractState.step === 'review' && (
        <CVImportReview
          data={extractState.result.data}
          warnings={extractState.result.warnings}
          onApply={applyExtracted}
          onDiscard={() => setExtractState({ step: 'idle' })}
        />
      )}

      {/* CV metadata fields */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            CV Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Senior Dev CV v2"
            className={`input-field ${errors.name ? 'border-red-400 focus:ring-red-300' : ''}`}
          />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Target Role
          </label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Frontend Engineer"
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Notes
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any notes about this CV version..."
          rows={2}
          className="input-field resize-none"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary"
        >
          {submitting ? 'Saving…' : 'Save CV'}
        </button>
      </div>
    </form>
  )
}
