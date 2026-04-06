'use client'

import { useRef, useState } from 'react'
import { generateThumbnailBlob } from '@/lib/pdfThumbnail'

interface UploadedFile {
  fileUrl: string
  originalFileName: string
  mimeType: string
  fileSize: number
  thumbnailUrl?: string
}

interface CVUploadFieldProps {
  onUpload: (data: UploadedFile) => void
  onClear: () => void
  uploaded: UploadedFile | null
}

async function uploadThumbnail(blob: Blob, baseName: string): Promise<string | null> {
  try {
    const form = new FormData()
    const safe = baseName.replace(/\.pdf$/i, '') || 'cv'
    form.append('file', new File([blob], `${safe}-thumb.png`, { type: 'image/png' }))
    form.append('kind', 'thumbnail')
    const res = await fetch('/api/upload/cv', { method: 'POST', body: form })
    if (!res.ok) return null
    const data = await res.json()
    return data.fileUrl ?? null
  } catch {
    return null
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function CVUploadField({ onUpload, onClear, uploaded }: CVUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')

    if (file.type !== 'application/pdf') {
      setError('Only PDF files are accepted.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File must be under 10 MB.')
      return
    }

    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)

      const res = await fetch('/api/upload/cv', { method: 'POST', body: form })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Upload failed.')
        return
      }

      // Generate + upload thumbnail in parallel — don't block on failure
      const thumbBlob = await generateThumbnailBlob(file)
      let thumbnailUrl: string | undefined
      if (thumbBlob) {
        const url = await uploadThumbnail(thumbBlob, file.name)
        if (url) thumbnailUrl = url
      }

      onUpload({ ...(data as UploadedFile), thumbnailUrl })
    } catch {
      setError('Upload failed. Please try again.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  if (uploaded) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-green-600 text-xl">📄</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-green-800">
              {uploaded.originalFileName}
            </p>
            <p className="text-xs text-green-600">{formatBytes(uploaded.fileSize)}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="ml-3 shrink-0 text-xs text-green-700 underline hover:text-green-900"
        >
          Remove
        </button>
      </div>
    )
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current?.click()}
        className="cursor-pointer rounded-lg border-2 border-dashed border-slate-300 px-6 py-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40"
      >
        {uploading ? (
          <p className="text-sm text-slate-500">Uploading…</p>
        ) : (
          <>
            <span className="text-3xl">📎</span>
            <p className="mt-2 text-sm font-medium text-slate-700">
              Click to upload PDF
            </p>
            <p className="mt-1 text-xs text-slate-400">PDF only · max 10 MB</p>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleChange}
      />
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  )
}
