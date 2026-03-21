'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Application, ApplicationFilters, ApplicationStatus, CVVersion, DashboardStats, Reminder } from '@/types'
import DashboardCards from './DashboardCards'
import AddCVForm from './AddCVForm'
import AddApplicationForm from './AddApplicationForm'
import FiltersBar from './FiltersBar'
import ApplicationsTable from './ApplicationsTable'
import EditApplicationModal from './EditApplicationModal'
import RemindersWidget from './RemindersWidget'
import AnalyticsSection from './AnalyticsSection'

interface DashboardClientProps {
  initialApplications: Application[]
  initialCVs: CVVersion[]
  stats: DashboardStats
  reminders: Reminder[]
}

const EMPTY_FILTERS: ApplicationFilters = {
  search: '',
  workType: '',
  status: '',
  cvId: '',
}

export default function DashboardClient({
  initialApplications,
  initialCVs,
  stats,
  reminders,
}: DashboardClientProps) {
  const router = useRouter()

  const [filters, setFilters] = useState<ApplicationFilters>(EMPTY_FILTERS)
  const [editingApp, setEditingApp] = useState<Application | null>(null)
  const [showCVForm, setShowCVForm] = useState(false)
  const [showAppForm, setShowAppForm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return initialApplications.filter((app) => {
      if (filters.search) {
        const q = filters.search.toLowerCase()
        if (
          !app.companyName.toLowerCase().includes(q) &&
          !app.jobTitle.toLowerCase().includes(q)
        )
          return false
      }
      if (filters.workType && app.workType !== filters.workType) return false
      if (filters.status && app.status !== filters.status) return false
      if (filters.cvId === 'none' && app.cvId !== null) return false
      if (filters.cvId && filters.cvId !== 'none' && app.cvId !== filters.cvId) return false
      return true
    })
  }, [initialApplications, filters])

  function refresh() {
    router.refresh()
  }

  async function handleStatusChange(id: string, status: ApplicationStatus) {
    await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    refresh()
  }

  async function handleDelete(app: Application) {
    if (!confirm(`Delete application at ${app.companyName}? This cannot be undone.`)) return
    setDeletingId(app.id)
    try {
      await fetch(`/api/applications/${app.id}`, { method: 'DELETE' })
      refresh()
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDeleteCV(id: string) {
    if (!confirm('Delete this CV? Any linked applications will lose the CV reference.')) return
    await fetch(`/api/cvs/${id}`, { method: 'DELETE' })
    refresh()
  }

  return (
    <>
      {/* Stats */}
      <DashboardCards stats={stats} />

      {/* Reminders widget */}
      <RemindersWidget reminders={reminders} />

      {/* CV Management */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="section-title">CV Versions</h2>
          <button
            type="button"
            onClick={() => setShowCVForm((v) => !v)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            {showCVForm ? 'Close' : '+ Add CV'}
          </button>
        </div>

        {showCVForm && (
          <div className="card-body border-b border-slate-100">
            <AddCVForm
              onCreated={() => {
                setShowCVForm(false)
                refresh()
              }}
            />
          </div>
        )}

        <div className="card-body">
          {initialCVs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center">
              <p className="text-sm text-slate-400">No CV versions yet. Add one above.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {initialCVs.map((cv) => (
                <div
                  key={cv.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 hover:bg-slate-50 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{cv.name}</p>
                    <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-slate-400">
                      {cv.targetRole && <span>{cv.targetRole}</span>}
                      <span className="text-slate-300">·</span>
                      <a
                        href={`/api/download?url=${encodeURIComponent(cv.fileUrl)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-500 hover:text-indigo-700 hover:underline"
                      >
                        {cv.originalFileName}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCV(cv.id)}
                    className="ml-4 shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-red-500 hover:bg-red-50 border border-red-200 transition"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Application */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="section-title">Add Application</h2>
          <button
            type="button"
            onClick={() => setShowAppForm((v) => !v)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            {showAppForm ? 'Close' : '+ New Application'}
          </button>
        </div>
        {showAppForm && (
          <div className="card-body">
            <AddApplicationForm
              cvs={initialCVs}
              onCreated={() => {
                setShowAppForm(false)
                refresh()
              }}
            />
          </div>
        )}
      </div>

      {/* Applications table */}
      <div className="space-y-4">
        <div className="card card-body">
          <FiltersBar
            filters={filters}
            onChange={setFilters}
            cvs={initialCVs}
            onClear={() => setFilters(EMPTY_FILTERS)}
          />
        </div>

        {deletingId && (
          <p className="text-xs text-slate-400">Deleting…</p>
        )}

        <ApplicationsTable
          applications={filtered}
          onStatusChange={handleStatusChange}
          onEdit={setEditingApp}
          onDelete={handleDelete}
        />
      </div>

      {/* Analytics */}
      <AnalyticsSection applications={initialApplications} />

      {/* Edit modal */}
      <EditApplicationModal
        application={editingApp}
        cvs={initialCVs}
        onClose={() => setEditingApp(null)}
        onSaved={refresh}
      />
    </>
  )
}
