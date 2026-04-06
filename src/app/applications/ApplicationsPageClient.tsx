'use client'

import { useState, useMemo, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Plus, Filter, X, Bell } from 'lucide-react'
import { Application, ApplicationFilters, ApplicationStatus, CVVersion, STATUS_OPTIONS, ReminderType } from '@/types'
import AppShell from '@/components/AppShell'
import ApplicationsTable from '@/components/ApplicationsTable'
import FiltersBar from '@/components/FiltersBar'
import EditApplicationModal from '@/components/EditApplicationModal'
import AddApplicationForm from '@/components/AddApplicationForm'
import AddReminderModal from '@/components/AddReminderModal'
import ApplicationMap from '@/components/ApplicationMap'
import { getPresetsForStatus, buildPresetDueAt, buildPresetTitle, ReminderPreset } from '@/lib/reminderPresets'

const EMPTY_FILTERS: ApplicationFilters = { search: '', workType: '', status: '', cvId: '' }

const STATUS_FILTERS = ['All', ...STATUS_OPTIONS]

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

interface ReminderTemplate { title: string; type: ReminderType; dueAt: string }
interface Suggestion {
  appId: string
  companyName: string
  newStatus: string
  presets: ReminderPreset[]
}

interface Props {
  initialApplications: Application[]
  initialCVs: CVVersion[]
  userName: string
}

export default function ApplicationsPageClient({ initialApplications, initialCVs, userName }: Props) {
  const router = useRouter()
  const [applications, setApplications] = useState<Application[]>(initialApplications)
  const [search, setSearch] = useState('')
  const [activeStatusFilter, setActiveStatusFilter] = useState('All')
  const [filters, setFilters] = useState<ApplicationFilters>(EMPTY_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [editingApp, setEditingApp] = useState<Application | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [reminderApp, setReminderApp] = useState<{ id: string; companyName: string; status: string } | null>(null)
  const [reminderTemplate, setReminderTemplate] = useState<ReminderTemplate | undefined>(undefined)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const [applyingPreset, setApplyingPreset] = useState<string | null>(null)

  // Sync when server data changes (e.g. after router.refresh)
  useEffect(() => { setApplications(initialApplications) }, [initialApplications])

  function refresh() { router.refresh() }

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      if (search) {
        const q = search.toLowerCase()
        if (!app.companyName.toLowerCase().includes(q) && !app.jobTitle.toLowerCase().includes(q)) return false
      }
      if (activeStatusFilter !== 'All' && app.status !== activeStatusFilter) return false
      if (filters.workType && app.workType !== filters.workType) return false
      if (filters.cvId === 'none' && app.cvId !== null) return false
      if (filters.cvId && filters.cvId !== 'none' && app.cvId !== filters.cvId) return false
      return true
    })
  }, [applications, search, activeStatusFilter, filters])

  async function handleStatusChange(id: string, status: ApplicationStatus) {
    await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setApplications(prev => prev.map(a => a.id === id ? { ...a, status } : a))

    const presets = getPresetsForStatus(status)
    if (presets.length > 0) {
      const app = applications.find(a => a.id === id)
      if (app) {
        setSuggestion({ appId: id, companyName: app.companyName, newStatus: status, presets })
      }
    }
  }

  function handleSetReminder(app: Application) {
    const presets = getPresetsForStatus(app.status)
    const defaultPreset = presets[0]
    setReminderApp({ id: app.id, companyName: app.companyName, status: app.status })
    if (defaultPreset) {
      setReminderTemplate({
        title: buildPresetTitle(defaultPreset.titleTemplate, app.companyName),
        type: defaultPreset.type,
        dueAt: buildPresetDueAt(defaultPreset.daysOffset, defaultPreset.hourOfDay),
      })
    } else {
      setReminderTemplate(undefined)
    }
  }

  async function applyPreset(preset: ReminderPreset, appId: string, companyName: string) {
    setApplyingPreset(preset.label)
    try {
      await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: appId,
          title: buildPresetTitle(preset.titleTemplate, companyName),
          type: preset.type,
          dueAt: buildPresetDueAt(preset.daysOffset, preset.hourOfDay),
          notificationMethod: 'IN_APP',
        }),
      })
      setSuggestion(null)
    } finally {
      setApplyingPreset(null)
    }
  }

  async function handleDelete(app: Application) {
    if (!confirm(`Delete application at ${app.companyName}?`)) return
    setDeletingId(app.id)
    try {
      await fetch(`/api/applications/${app.id}`, { method: 'DELETE' })
      setApplications(prev => prev.filter(a => a.id !== app.id))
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
            <h1 className="text-2xl font-bold text-foreground">Applications</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{applications.length} total</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="hidden lg:flex items-center gap-2 rounded-xl gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" /> Add Application
          </button>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1 max-w-[320px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Search applications..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 h-10 w-full rounded-xl bg-card border border-border text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setActiveStatusFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                  activeStatusFilter === f
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card text-muted-foreground border-border hover:border-primary/40'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowFilters(v => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition h-10 ml-auto ${showFilters ? 'border-primary text-primary bg-accent' : 'border-border text-muted-foreground hover:bg-muted'}`}
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </button>
        </div>

        {showFilters && (
          <div className="mb-5 rounded-2xl border border-border bg-card p-4">
            <FiltersBar
              filters={filters}
              onChange={setFilters}
              cvs={initialCVs}
              onClear={() => setFilters(EMPTY_FILTERS)}
            />
          </div>
        )}

        {/* Application Map — collapsible overview */}
        <ApplicationMap applications={filtered} />

        {deletingId && <p className="mb-3 text-xs text-muted-foreground">Deleting…</p>}

        {/* Table */}
        <ApplicationsTable
          applications={filtered}
          onStatusChange={handleStatusChange}
          onEdit={setEditingApp}
          onDelete={handleDelete}
          onSetReminder={handleSetReminder}
        />

        {/* Mobile Add button */}
        <button
          onClick={() => setShowAddModal(true)}
          className="lg:hidden fixed bottom-20 right-4 z-20 flex items-center gap-2 rounded-2xl gradient-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-card-lg"
        >
          <Plus className="h-4 w-4" /> Add Application
        </button>
      </div>

      {showAddModal && (
        <Modal title="Add Application" onClose={() => setShowAddModal(false)}>
          <AddApplicationForm
            cvs={initialCVs}
            onCreated={() => { setShowAddModal(false); refresh() }}
          />

        </Modal>
      )}

      <EditApplicationModal
        application={editingApp}
        cvs={initialCVs}
        onClose={() => setEditingApp(null)}
        onSaved={(updated) => {
          setApplications(prev => prev.map(a => a.id === updated.id ? { ...a, ...updated } : a))
        }}
      />

      {/* Suggestion banner */}
      {suggestion && (
        <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-sm px-4 pointer-events-none">
          <div className="bg-card border border-border rounded-2xl shadow-card-lg p-4 pointer-events-auto">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary shrink-0" />
                <p className="text-sm font-medium text-foreground">
                  Set a reminder for <span className="text-primary">{suggestion.companyName}</span>?
                </p>
              </div>
              <button
                onClick={() => setSuggestion(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted transition shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestion.presets.map(preset => (
                <button
                  key={preset.label}
                  onClick={() => applyPreset(preset, suggestion.appId, suggestion.companyName)}
                  disabled={applyingPreset === preset.label}
                  className="rounded-xl bg-primary/10 border border-primary/20 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition disabled:opacity-60"
                >
                  {applyingPreset === preset.label ? 'Adding…' : preset.label}
                </button>
              ))}
              <button
                onClick={() => {
                  const app = applications.find(a => a.id === suggestion.appId)
                  if (app) handleSetReminder(app)
                  setSuggestion(null)
                }}
                className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition"
              >
                Custom…
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reminder modal */}
      {reminderApp && (
        <AddReminderModal
          open={true}
          applicationId={reminderApp.id}
          template={reminderTemplate}
          onClose={() => { setReminderApp(null); setReminderTemplate(undefined) }}
          onSaved={() => { setReminderApp(null); setReminderTemplate(undefined) }}
        />
      )}
    </AppShell>
  )
}
