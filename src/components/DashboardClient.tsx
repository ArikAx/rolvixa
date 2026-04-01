'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Briefcase, FileText, BellRing, BarChart3,
  Plus, Upload, ChevronRight, X, Bell,
} from 'lucide-react'
import Link from 'next/link'
import { Application, ApplicationFilters, ApplicationStatus, CVVersion, DashboardStats, Reminder, ReminderType } from '@/types'
import AppShell from './AppShell'
import AddCVForm from './AddCVForm'
import AddApplicationForm from './AddApplicationForm'
import FiltersBar from './FiltersBar'
import ApplicationsTable from './ApplicationsTable'
import EditApplicationModal from './EditApplicationModal'
import AnalyticsSection from './AnalyticsSection'
import StatusBadge from './StatusBadge'
import AddReminderModal from './AddReminderModal'
import { getPresetsForStatus, buildPresetDueAt, buildPresetTitle, ReminderPreset } from '@/lib/reminderPresets'

function fmtDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

interface DashboardClientProps {
  initialApplications: Application[]
  initialCVs: CVVersion[]
  stats: DashboardStats
  reminders: Reminder[]
  userName: string
}

const EMPTY_FILTERS: ApplicationFilters = { search: '', workType: '', status: '', cvId: '' }

interface ReminderTemplate { title: string; type: ReminderType; dueAt: string }
interface Suggestion {
  appId: string
  companyName: string
  newStatus: string
  presets: ReminderPreset[]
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

export default function DashboardClient({
  initialApplications,
  initialCVs,
  stats,
  reminders,
  userName,
}: DashboardClientProps) {
  const router = useRouter()
  const [filters, setFilters] = useState<ApplicationFilters>(EMPTY_FILTERS)
  const [editingApp, setEditingApp] = useState<Application | null>(null)
  const [showCVModal, setShowCVModal] = useState(false)
  const [showAppModal, setShowAppModal] = useState(false)
  const [showAllApps, setShowAllApps] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [reminderApp, setReminderApp] = useState<{ id: string; companyName: string; status: string } | null>(null)
  const [reminderTemplate, setReminderTemplate] = useState<ReminderTemplate | undefined>(undefined)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const [applyingPreset, setApplyingPreset] = useState<string | null>(null)
  function refresh() { router.refresh() }

  const inProgress = useMemo(
    () => initialApplications.filter(a => !['REJECTED', 'ACCEPTED', 'GHOSTED'].includes(a.status)).length,
    [initialApplications],
  )

  const thisWeekCount = useMemo(() => {
    const week = new Date(); week.setDate(week.getDate() - 7)
    return initialApplications.filter(a => new Date(a.createdAt) > week).length
  }, [initialApplications])

  const filtered = useMemo(() => {
    return initialApplications.filter((app) => {
      if (filters.search) {
        const q = filters.search.toLowerCase()
        if (!app.companyName.toLowerCase().includes(q) && !app.jobTitle.toLowerCase().includes(q)) return false
      }
      if (filters.workType && app.workType !== filters.workType) return false
      if (filters.status && app.status !== filters.status) return false
      if (filters.cvId === 'none' && app.cvId !== null) return false
      if (filters.cvId && filters.cvId !== 'none' && app.cvId !== filters.cvId) return false
      return true
    })
  }, [initialApplications, filters])

  const pipelineStages = useMemo(() => {
    const m: Record<string, number> = { Applied: 0, 'Phone Screen': 0, Interview: 0, Offer: 0 }
    initialApplications.forEach(a => {
      if (a.status === 'APPLIED') m['Applied']++
      else if (a.status === 'HR') m['Phone Screen']++
      else if (a.status === 'INTERVIEW') m['Interview']++
      else if (a.status === 'OFFER') m['Offer']++
    })
    return m
  }, [initialApplications])

  async function handleStatusChange(id: string, status: ApplicationStatus) {
    await fetch(`/api/applications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    refresh()

    const presets = getPresetsForStatus(status)
    if (presets.length > 0) {
      const app = initialApplications.find(a => a.id === id)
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

  const [greeting] = useState(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })

  const statsCards = [
    { title: 'Total Applications', value: stats.total, subtext: `+${thisWeekCount} this week` },
    { title: 'In Progress', value: inProgress, subtext: `${stats.offers} offer${stats.offers !== 1 ? 's' : ''}` },
    { title: 'Interviews', value: stats.interviews, subtext: `${stats.rejected} rejected` },
  ]

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-[1400px] mx-auto">

        {/* Greeting */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{greeting}, {userName} 👋</h1>
            <p className="text-sm text-muted-foreground mt-1">Here&apos;s an overview of your job search</p>
          </div>
          <span className="hidden lg:block text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </div>

        {/* Stats */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 mb-6">
          {statsCards.map(({ title, value, subtext }) => (
            <div key={title} className="bg-card rounded-2xl border border-border shadow-card p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
              <p className="text-3xl font-bold text-foreground mt-1">{value}</p>
              <p className="text-xs text-muted-foreground mt-1">{subtext}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row gap-5">

          {/* ── Center column ── */}
          <div className="flex-1 min-w-0 space-y-5">

            {/* Recent Applications */}
            <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary" />
                  <h2 className="text-base font-semibold text-foreground">
                    {showAllApps ? 'All Applications' : 'Recent Applications'}
                  </h2>
                </div>
                <Link
                  href="/applications"
                  className="text-xs font-medium text-primary hover:opacity-80 transition flex items-center gap-1"
                >
                  View all <ChevronRight className="h-3 w-3" />
                </Link>
              </div>

              {initialApplications.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">No applications yet. Add your first one!</p>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {['Position', 'Company', 'Status', 'Applied', ''].map(h => (
                            <th key={h} className="text-left text-xs font-semibold text-muted-foreground px-5 py-3 uppercase tracking-wide">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {initialApplications.slice(0, 6).map((app) => (
                          <tr
                            key={app.id}
                            className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                            onClick={() => setEditingApp(app)}
                          >
                            <td className="px-5 py-[18px] text-sm font-semibold text-foreground">{app.jobTitle}</td>
                            <td className="px-5 py-[18px] text-sm text-muted-foreground">
                              {app.jobLink ? (
                                <a href={app.jobLink} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="hover:text-primary hover:underline">
                                  {app.companyName}
                                </a>
                              ) : app.companyName}
                            </td>
                            <td className="px-5 py-[18px]"><StatusBadge status={app.status} /></td>
                            <td className="px-5 py-[18px] text-sm text-muted-foreground">{fmtDate(app.applicationDate ?? app.createdAt)}</td>
                            <td className="px-5 py-[18px] text-right"><ChevronRight className="inline h-4 w-4 text-muted-foreground" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Mobile cards */}
                  <div className="lg:hidden divide-y divide-border">
                    {initialApplications.slice(0, 6).map((app) => (
                      <div key={app.id} className="px-4 py-4 hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => setEditingApp(app)}>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="text-sm font-semibold text-foreground leading-tight">{app.jobTitle}</p>
                          <StatusBadge status={app.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">{app.companyName}</p>
                        <p className="text-xs text-muted-foreground mt-1">{fmtDate(app.applicationDate ?? app.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Pipeline */}
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h2 className="text-base font-semibold text-foreground mb-4">Application Pipeline</h2>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                {Object.entries(pipelineStages).map(([stage, count]) => (
                  <div key={stage} className="rounded-xl bg-muted/50 p-4 text-center">
                    <p className="text-3xl font-bold text-foreground">{count}</p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">{stage}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Analytics */}
            <AnalyticsSection applications={initialApplications} />
          </div>

          {/* ── Right sidebar ── */}
          <div className="lg:w-[280px] flex flex-col gap-5">

            {/* Reminders */}
            {(() => {
              const now = new Date()
              const todayStart = new Date(); todayStart.setHours(0,0,0,0)
              const tomorrowStart = new Date(todayStart.getTime() + 86400000)
              const overdueCount = reminders.filter(r => !r.completed && new Date(r.dueAt) < todayStart).length
              const todayCount = reminders.filter(r => !r.completed && new Date(r.dueAt) >= todayStart && new Date(r.dueAt) < tomorrowStart).length
              const next3 = reminders.filter(r => !r.completed).slice(0, 3)
              return (
                <div className="bg-card rounded-2xl border border-border shadow-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <BellRing className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold text-foreground">Reminders</h3>
                    <Link href="/reminders" className="ml-auto text-xs font-medium text-primary hover:opacity-80">View all</Link>
                  </div>

                  {(overdueCount > 0 || todayCount > 0) && (
                    <div className="flex gap-2 mb-3">
                      {overdueCount > 0 && (
                        <Link href="/reminders" className="flex-1 flex flex-col items-center rounded-xl bg-destructive/10 border border-destructive/20 py-2 px-3 hover:bg-destructive/15 transition">
                          <span className="text-lg font-bold text-destructive">{overdueCount}</span>
                          <span className="text-xs text-destructive/80">Overdue</span>
                        </Link>
                      )}
                      {todayCount > 0 && (
                        <Link href="/reminders" className="flex-1 flex flex-col items-center rounded-xl bg-amber-500/10 border border-amber-500/20 py-2 px-3 hover:bg-amber-500/15 transition">
                          <span className="text-lg font-bold text-amber-400">{todayCount}</span>
                          <span className="text-xs text-amber-400/80">Today</span>
                        </Link>
                      )}
                    </div>
                  )}

                  {next3.length === 0 ? (
                    <p className="py-3 text-center text-sm text-muted-foreground">No active reminders</p>
                  ) : (
                    <div className="space-y-2.5">
                      {next3.map(r => {
                        const isOverdue = new Date(r.dueAt) < now
                        return (
                          <div key={r.id} className="flex items-start gap-2.5">
                            <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isOverdue ? 'bg-destructive' : 'bg-primary'}`} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground leading-tight truncate">{r.title}</p>
                              <p className={`text-xs mt-0.5 ${isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                                {fmtDate(r.dueAt)}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })()}

            {/* Quick Actions */}
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Quick Actions</h3>
              <div className="space-y-2">
                {[
                  { label: 'Add Application', icon: Plus, action: () => setShowAppModal(true) },
                  { label: 'Upload New CV', icon: Upload, action: () => setShowCVModal(true) },
{ label: 'View Analytics', icon: BarChart3, href: '/analytics' },
                ].map(({ label, icon: Icon, action, href }) => (
                  href ? (
                    <Link
                      key={label}
                      href={href}
                      className="flex w-full items-center gap-3 rounded-xl bg-muted/50 px-4 py-3 text-left transition hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-foreground">{label}</span>
                      <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                    </Link>
                  ) : (
                    <button
                      key={label}
                      onClick={action}
                      className="flex w-full items-center gap-3 rounded-xl bg-muted/50 px-4 py-3 text-left transition hover:bg-accent"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-foreground">{label}</span>
                      <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
                    </button>
                  )
                ))}
              </div>
            </div>

            {/* Recent CVs */}
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Recent CVs</h3>
                <Link href="/cvs" className="ml-auto text-xs font-medium text-primary hover:opacity-80">Manage</Link>
              </div>
              {initialCVs.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No CVs uploaded yet</p>
              ) : (
                <div className="space-y-2.5">
                  {initialCVs.slice(0, 3).map((cv) => (
                    <div key={cv.id}>
                      <p className="text-sm font-medium text-foreground leading-tight">{cv.name}</p>
                      {cv.targetRole && <p className="text-xs text-muted-foreground">{cv.targetRole}</p>}
                      <p className="text-xs text-muted-foreground">{fmtDate(cv.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showAppModal && (
        <Modal title="Add Application" onClose={() => setShowAppModal(false)}>
          <AddApplicationForm
            cvs={initialCVs}
            onCreated={() => { setShowAppModal(false); refresh() }}
          />
        </Modal>
      )}

      {showCVModal && (
        <Modal title="CV Versions" onClose={() => setShowCVModal(false)}>
          <div className="space-y-6">
            <AddCVForm onCreated={() => refresh()} />
            {initialCVs.length > 0 && (
              <div className="space-y-2 border-t border-border pt-4">
                <h4 className="text-sm font-semibold text-foreground">Your CVs</h4>
                {initialCVs.map((cv) => (
                  <div key={cv.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">{cv.name}</p>
                      {cv.targetRole && <p className="text-xs text-muted-foreground">{cv.targetRole}</p>}
                    </div>
                    <button
                      onClick={() => handleDeleteCV(cv.id)}
                      className="rounded-lg border border-destructive/30 px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      <EditApplicationModal
        application={editingApp}
        cvs={initialCVs}
        onClose={() => setEditingApp(null)}
        onSaved={refresh}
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
                  const app = initialApplications.find(a => a.id === suggestion.appId)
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
