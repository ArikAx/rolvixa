'use client'

import { useEffect, useState } from 'react'
import { FileUser, Plus, X, Eye, Download, Trash2, FileText } from 'lucide-react'
import { CVVersion } from '@/types'
import { generateThumbnailDataUrl } from '@/lib/pdfThumbnail'
import AppShell from '@/components/AppShell'
import AddCVForm from '@/components/AddCVForm'

function fmtDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Modal({ title, onClose, children }: Readonly<{ title: string; onClose: () => void; children: React.ReactNode }>) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16">
      <div className="w-full max-w-2xl rounded-2xl border border-border bg-card shadow-card-lg">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-bold text-foreground">{title}</h2>
          <button onClick={onClose} className="rounded-xl p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

interface Props {
  initialCVs: CVVersion[]
  userName: string
}

interface CVCardProps {
  cv: CVVersion
  deleting: boolean
  onDelete: (cv: CVVersion) => void
}

function Thumbnail({ cv }: Readonly<{ cv: CVVersion }>) {
  const [legacyDataUrl, setLegacyDataUrl] = useState<string | null>(null)
  const [legacyLoading, setLegacyLoading] = useState(false)

  // For CVs uploaded before thumbnails existed, render page 1 on-the-fly
  // from the PDF streamed via our auth-aware proxy route.
  useEffect(() => {
    if (cv.thumbnailUrl) return
    let cancelled = false
    setLegacyLoading(true)
    fetch(`/api/cvs/${cv.id}/file`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => generateThumbnailDataUrl(buf))
      .then((url) => {
        if (!cancelled) setLegacyDataUrl(url)
      })
      .catch(() => { /* fallback icon will show */ })
      .finally(() => { if (!cancelled) setLegacyLoading(false) })
    return () => { cancelled = true }
  }, [cv.id, cv.thumbnailUrl])

  const src = cv.thumbnailUrl ? `/api/cvs/${cv.id}/file?kind=thumbnail` : legacyDataUrl

  if (src) {
    return (
      <div className="relative w-full aspect-[3/4] overflow-hidden rounded-xl border border-border bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${cv.name} preview`}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      </div>
    )
  }
  return (
    <div className="flex w-full aspect-[3/4] items-center justify-center rounded-xl border border-border bg-gradient-to-br from-muted/60 to-accent/40">
      {legacyLoading ? (
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
      ) : (
        <FileText className="h-10 w-10 text-muted-foreground/60" />
      )}
    </div>
  )
}

function CVCard({ cv, deleting, onDelete }: Readonly<CVCardProps>) {
  const viewUrl = `/api/cvs/${cv.id}/file`
  const downloadUrl = `/api/cvs/${cv.id}/file?download=1`
  return (
    <div className="group relative bg-card rounded-2xl border border-border shadow-card hover:shadow-card-lg transition-all duration-200 p-4 flex flex-col gap-4">
      {/* Preview */}
      <a
        href={viewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative overflow-hidden rounded-xl"
        aria-label={`View ${cv.name}`}
      >
        <Thumbnail cv={cv} />
        <div className="absolute inset-0 rounded-xl bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-lg">
            <Eye className="h-3.5 w-3.5" /> Preview
          </span>
        </div>
      </a>

      {/* Meta */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground leading-tight truncate" title={cv.name}>
          {cv.name}
        </p>
        {cv.targetRole && (
          <p className="text-xs text-muted-foreground mt-1 truncate" title={cv.targetRole}>
            {cv.targetRole}
          </p>
        )}
        <p className="text-xs text-muted-foreground mt-1">
          Updated {fmtDate(cv.updatedAt ?? cv.createdAt)}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-3 border-t border-border">
        <a
          href={viewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-muted px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent transition"
        >
          <Eye className="h-3.5 w-3.5" /> View
        </a>
        <a
          href={downloadUrl}
          download={cv.originalFileName}
          className="inline-flex items-center justify-center rounded-xl bg-muted px-2.5 py-2 text-xs font-semibold text-foreground hover:bg-accent transition"
          aria-label="Download"
          title="Download"
        >
          <Download className="h-3.5 w-3.5" />
        </a>
        <button
          onClick={() => onDelete(cv)}
          disabled={deleting}
          className="inline-flex items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-2.5 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 transition disabled:opacity-50"
          aria-label="Delete"
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

export default function CVsPageClient({ initialCVs, userName }: Readonly<Props>) {
  const [cvs, setCVs] = useState<CVVersion[]>(initialCVs)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleDelete(cv: CVVersion) {
    if (!confirm(`Delete "${cv.name}"? Any linked applications will lose the CV reference.`)) return
    setDeletingId(cv.id)
    try {
      const res = await fetch(`/api/cvs/${cv.id}`, { method: 'DELETE' })
      if (res.ok) {
        setCVs(prev => prev.filter(x => x.id !== cv.id))
      }
    } finally {
      setDeletingId(null)
    }
  }

  function handleCreated(cv: CVVersion) {
    setCVs(prev => [cv, ...prev])
    setShowUploadModal(false)
  }

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">CVs</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {cvs.length} document{cvs.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className="hidden lg:flex items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" /> Upload CV
          </button>
        </div>

        {/* Mobile upload button */}
        <div className="lg:hidden mb-4">
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl gradient-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Upload CV (PDF)
          </button>
        </div>

        {cvs.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent">
              <FileUser className="h-7 w-7 text-primary" />
            </div>
            <p className="text-base font-semibold text-foreground">No CVs yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Upload your first CV to get started</p>
            <button
              onClick={() => setShowUploadModal(true)}
              className="mt-4 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Upload CV
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {cvs.map((cv) => (
              <CVCard
                key={cv.id}
                cv={cv}
                deleting={deletingId === cv.id}
                onDelete={handleDelete}
              />
            ))}

            {/* Add new card */}
            <button
              onClick={() => setShowUploadModal(true)}
              className="bg-muted/30 rounded-2xl border-2 border-dashed border-border p-5 flex flex-col items-center justify-center gap-3 hover:border-primary/40 hover:bg-accent/40 transition-all group min-h-[280px]"
            >
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center group-hover:bg-accent transition-colors">
                <Plus className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <p className="text-sm text-muted-foreground group-hover:text-foreground font-medium transition-colors">
                Add new CV
              </p>
            </button>
          </div>
        )}
      </div>

      {showUploadModal && (
        <Modal title="Upload New CV" onClose={() => setShowUploadModal(false)}>
          <AddCVForm onCreated={handleCreated} />
        </Modal>
      )}
    </AppShell>
  )
}
