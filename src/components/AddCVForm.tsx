'use client'

import { useState } from 'react'
import CVUploadField from './CVUploadField'

interface UploadedFile {
  fileUrl: string
  originalFileName: string
  mimeType: string
  fileSize: number
}

interface AddCVFormProps {
  onCreated: () => void
}

interface FieldError {
  [key: string]: string
}

export default function AddCVForm({ onCreated }: AddCVFormProps) {
  const [name, setName] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [notes, setNotes] = useState('')
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState<FieldError>({})
  const [serverError, setServerError] = useState('')
  function validate(): boolean {
    const e: FieldError = {}
    if (!name.trim()) e.name = 'CV name is required'
    if (!uploadedFile) e.file = 'Please upload a PDF file'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleFileUpload(file: UploadedFile) {
    setUploadedFile(file)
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
      onCreated()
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
          onClear={() => setUploadedFile(null)}
        />
        {errors.file && <p className="mt-1 text-xs text-red-600">{errors.file}</p>}
      </div>

      {/* Extract info from CV — temporarily hidden */}
      {/* {uploadedFile && extractState.step === 'idle' && ( ... )} */}
      {/* {extractState.step === 'loading' && ( ... spinner ... )} */}
      {/* {extractState.step === 'error' && ( ... )} */}
      {/* {extractState.step === 'review' && ( <CVImportReview ... /> )} */}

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
