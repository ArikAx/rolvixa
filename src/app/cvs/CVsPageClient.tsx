'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileUser, Plus, X } from 'lucide-react'
import { CVVersion } from '@/types'
import AppShell from '@/components/AppShell'
import AddCVForm from '@/components/AddCVForm'

function fmtDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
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

export default function CVsPageClient({ initialCVs, userName }: Props) {
  const router = useRouter()
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function refresh() { router.refresh() }

  async function handleDelete(cv: CVVersion) {
    if (!confirm(`Delete "${cv.name}"? Any linked applications will lose the CV reference.`)) return
    setDeletingId(cv.id)
    try {
      await fetch(`/api/cvs/${cv.id}`, { method: 'DELETE' })
      refresh()
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">CVs</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{initialCVs.length} document{initialCVs.length !== 1 ? 's' : ''}</p>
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

        {initialCVs.length === 0 ? (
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
          <>
            {/* Desktop grid */}
            <div className="hidden lg:grid grid-cols-3 gap-4">
              {initialCVs.map((cv) => (
                <div
                  key={cv.id}
                  className="bg-card rounded-2xl border border-border shadow-card p-5 flex flex-col gap-4 hover:shadow-card-lg transition-shadow"
                >
                  <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center">
                    <FileUser className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-foreground leading-tight">{cv.name}</p>
                    {cv.targetRole && <p className="text-xs text-muted-foreground mt-1">{cv.targetRole}</p>}
                    <p className="text-xs text-muted-foreground mt-1">Uploaded {fmtDate(cv.createdAt)}</p>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <button
                      onClick={() => handleDelete(cv)}
                      disabled={deletingId === cv.id}
                      className="w-full rounded-xl border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 transition"
                    >
                      {deletingId === cv.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))}

              {/* Add new card */}
              <button
                onClick={() => setShowUploadModal(true)}
                className="bg-muted/40 rounded-2xl border-2 border-dashed border-border p-5 flex flex-col items-center justify-center gap-3 hover:border-primary/40 hover:bg-accent/40 transition-all group min-h-[200px]"
              >
                <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center group-hover:bg-accent transition-colors">
                  <Plus className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <p className="text-sm text-muted-foreground group-hover:text-foreground font-medium transition-colors">
                  Add new CV
                </p>
              </button>
            </div>

            {/* Mobile list */}
            <div className="lg:hidden space-y-3">
              {initialCVs.map((cv) => (
                <div key={cv.id} className="bg-card rounded-2xl border border-border shadow-card p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shrink-0">
                      <FileUser className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground leading-tight">{cv.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {cv.targetRole ? `${cv.targetRole} · ` : ''}Uploaded {fmtDate(cv.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border">
                    <button
                      onClick={() => handleDelete(cv)}
                      disabled={deletingId === cv.id}
                      className="w-full rounded-xl border border-destructive/30 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition"
                    >
                      {deletingId === cv.id ? '…' : 'Delete'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {showUploadModal && (
        <Modal title="Upload New CV" onClose={() => setShowUploadModal(false)}>
          <AddCVForm onCreated={() => { setShowUploadModal(false); refresh() }} />
        </Modal>
      )}
    </AppShell>
  )
}
