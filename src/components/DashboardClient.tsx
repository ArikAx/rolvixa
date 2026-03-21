'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Briefcase, LayoutDashboard, FileText, Wand2,
  BellRing, BarChart3, Settings, HelpCircle, Search,
  Plus, Upload, ChevronRight, X, Shield, LogOut,
} from 'lucide-react'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { Application, ApplicationFilters, ApplicationStatus, CVVersion, DashboardStats, Reminder } from '@/types'
import AddCVForm from './AddCVForm'
import AddApplicationForm from './AddApplicationForm'
import FiltersBar from './FiltersBar'
import ApplicationsTable from './ApplicationsTable'
import EditApplicationModal from './EditApplicationModal'
import AnalyticsSection from './AnalyticsSection'
import StatusBadge from './StatusBadge'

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

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Applications', icon: Briefcase },
  { label: 'CV Versions', icon: FileText },
  { label: 'Smart Import', icon: Wand2 },
  { label: 'Reminders', icon: BellRing },
  { label: 'Analytics', icon: BarChart3 },
]

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition">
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
  const [searchQuery, setSearchQuery] = useState('')
  const [activeNav, setActiveNav] = useState('Dashboard')
  const [showUserMenu, setShowUserMenu] = useState(false)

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

  function handleNavClick(label: string) {
    setActiveNav(label)
    if (label === 'Applications') { setShowAllApps(true); document.getElementById('applications')?.scrollIntoView({ behavior: 'smooth' }) }
    if (label === 'Analytics') document.getElementById('analytics')?.scrollIntoView({ behavior: 'smooth' })
    if (label === 'CV Versions') setShowCVModal(true)
    if (label === 'Reminders') document.getElementById('reminders')?.scrollIntoView({ behavior: 'smooth' })
  }

  const [greeting] = useState(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })

  const statsCards = [
    {
      title: 'Total Applications',
      value: stats.total,
      subtext: `+${thisWeekCount} this week`,
      icon: Briefcase,
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-600',
    },
    {
      title: 'In Progress',
      value: inProgress,
      subtext: `${stats.offers} offer${stats.offers !== 1 ? 's' : ''}`,
      icon: BellRing,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
    },
    {
      title: 'Interviews',
      value: stats.interviews,
      subtext: `${stats.rejected} rejected`,
      icon: FileText,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
    },
  ]

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">

        {/* ── Sidebar ── */}
        <aside className="flex flex-col border-r border-slate-200 bg-white/70 px-5 py-6">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white font-bold">✓</div>
            <span className="text-xl font-bold tracking-tight">ApplyTrack</span>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map(({ label, icon: Icon }) => (
              <button
                key={label}
                onClick={() => handleNavClick(label)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-medium transition ${
                  activeNav === label ? 'bg-violet-100 text-violet-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-6">
            {/* User menu popup — slides in above profile card */}
            {showUserMenu && (
              <div className="mb-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
                <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
                  <Settings className="h-4 w-4" />
                  Settings
                </button>
                <Link href="/account/security" className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
                  <Shield className="h-4 w-4" />
                  Security
                </Link>
                <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
                  <HelpCircle className="h-4 w-4" />
                  Help &amp; Feedback
                </button>
                <div className="mx-3 border-t border-slate-100" />
                <button
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-red-500 hover:bg-red-50 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}

            {/* Profile card — click to toggle */}
            <button
              onClick={() => setShowUserMenu(v => !v)}
              className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:bg-slate-50 transition"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-blue-400 text-sm font-bold text-white">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-sm font-semibold">{userName}</p>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${showUserMenu ? '-rotate-90' : 'rotate-90'}`} />
            </button>
          </div>
        </aside>

        {/* ── Main ── */}
        <main className="overflow-y-auto p-6 lg:p-8">

          {/* Top bar */}
          <div className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{greeting}, {userName} 👋</h1>
              <p className="mt-1 text-slate-500">Here&apos;s an overview of your job search</p>
            </div>
            <div className="flex flex-wrap gap-3 sm:items-center">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  placeholder="Search applications..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setFilters(f => ({ ...f, search: e.target.value }))
                    if (e.target.value) setShowAllApps(true)
                  }}
                  className="w-44 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
              <button
                onClick={() => setShowAppModal(true)}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:opacity-90 transition"
              >
                <Plus className="h-4 w-4" />
                Add Application
              </button>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_310px]">

            {/* ── Center column ── */}
            <div className="space-y-6">

              {/* Stats */}
              <div className="grid gap-4 md:grid-cols-3">
                {statsCards.map(({ title, value, subtext, icon: Icon, iconBg, iconColor }) => (
                  <div key={title} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500">{title}</p>
                        <p className="mt-2 text-4xl font-bold">{value}</p>
                        <p className="mt-1 text-sm text-slate-500">{subtext}</p>
                      </div>
                      <div className={`rounded-2xl p-2.5 ${iconBg}`}>
                        <Icon className={`h-5 w-5 ${iconColor}`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Applications */}
              <div id="applications" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-xl font-bold">
                    {showAllApps ? 'All Applications' : 'Recent Applications'}
                  </h2>
                  <button
                    onClick={() => setShowAllApps(v => !v)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 transition"
                  >
                    {showAllApps ? 'Show less' : 'View all'}
                  </button>
                </div>

                {!showAllApps ? (
                  initialApplications.length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-400">No applications yet. Add your first one!</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-left">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                            <th className="pb-3">Position</th>
                            <th className="pb-3">Company</th>
                            <th className="pb-3">Status</th>
                            <th className="pb-3">Applied</th>
                            <th className="pb-3" />
                          </tr>
                        </thead>
                        <tbody>
                          {initialApplications.slice(0, 6).map((app) => (
                            <tr
                              key={app.id}
                              className="cursor-pointer border-b border-slate-100 last:border-b-0 hover:bg-slate-50"
                              onClick={() => setEditingApp(app)}
                            >
                              <td className="py-3 pr-4 text-sm font-medium">{app.jobTitle}</td>
                              <td className="py-3 pr-4 text-sm text-slate-600">
                                {app.jobLink ? (
                                  <a href={app.jobLink} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="hover:text-indigo-600 hover:underline">
                                    {app.companyName}
                                  </a>
                                ) : app.companyName}
                              </td>
                              <td className="py-3 pr-4">
                                <StatusBadge status={app.status} />
                              </td>
                              <td className="py-3 pr-4 text-sm text-slate-500">
                                {fmtDate(app.applicationDate ?? app.createdAt)}
                              </td>
                              <td className="py-3 text-right text-slate-400">
                                <ChevronRight className="inline h-4 w-4" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : (
                  <div className="space-y-4">
                    <FiltersBar
                      filters={filters}
                      onChange={setFilters}
                      cvs={initialCVs}
                      onClear={() => { setFilters(EMPTY_FILTERS); setSearchQuery('') }}
                    />
                    {deletingId && <p className="text-xs text-slate-400">Deleting…</p>}
                    <ApplicationsTable
                      applications={filtered}
                      onStatusChange={handleStatusChange}
                      onEdit={setEditingApp}
                      onDelete={handleDelete}
                    />
                  </div>
                )}
              </div>

              {/* Pipeline */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-xl font-bold">Application Pipeline</h2>
                <div className="grid gap-3 sm:grid-cols-4">
                  {Object.entries(pipelineStages).map(([stage, count]) => (
                    <div key={stage} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                      <p className="text-3xl font-bold text-slate-800">{count}</p>
                      <p className="mt-1 text-sm font-medium text-slate-500">{stage}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Analytics */}
              <div id="analytics">
                <AnalyticsSection applications={initialApplications} />
              </div>
            </div>

            {/* ── Right sidebar ── */}
            <div className="space-y-6">

              {/* Reminders */}
              <div id="reminders" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold">Upcoming Reminders</h3>
                  <span className="text-sm font-medium text-violet-600">View all</span>
                </div>
                {reminders.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-400">No upcoming reminders</p>
                ) : (
                  <div className="space-y-3">
                    {reminders.slice(0, 3).map((r) => (
                      <div key={r.id} className="rounded-2xl border border-slate-100 p-4">
                        <p className="text-sm font-semibold">{r.title}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {fmtDate(r.dueDate)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="mb-4 text-lg font-bold">Quick Actions</h3>
                <div className="space-y-2">
                  {[
                    { label: 'Add Application', icon: Plus, action: () => setShowAppModal(true) },
                    { label: 'Upload New CV', icon: Upload, action: () => setShowCVModal(true) },
                    { label: 'Smart Import', icon: Wand2, action: () => {} },
                    { label: 'View Analytics', icon: BarChart3, action: () => document.getElementById('analytics')?.scrollIntoView({ behavior: 'smooth' }) },
                  ].map(({ label, icon: Icon, action }) => (
                    <button
                      key={label}
                      onClick={action}
                      className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-violet-600" />
                        <span className="text-sm font-medium">{label}</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent CVs */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold">Recent CVs</h3>
                  <button onClick={() => setShowCVModal(true)} className="text-sm font-medium text-violet-600">
                    Manage
                  </button>
                </div>
                {initialCVs.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-400">No CVs uploaded yet</p>
                ) : (
                  <div className="space-y-3">
                    {initialCVs.slice(0, 3).map((cv) => (
                      <div key={cv.id} className="rounded-2xl border border-slate-100 p-4">
                        <p className="text-sm font-semibold">{cv.name}</p>
                        {cv.targetRole && <p className="mt-0.5 text-xs text-slate-500">{cv.targetRole}</p>}
                        <p className="mt-1 text-xs text-slate-400">{fmtDate(cv.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ── Modals ── */}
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
              <div className="space-y-2 border-t border-slate-200 pt-4">
                <h4 className="text-sm font-semibold text-slate-700">Your CVs</h4>
                {initialCVs.map((cv) => (
                  <div key={cv.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium">{cv.name}</p>
                      {cv.targetRole && <p className="text-xs text-slate-500">{cv.targetRole}</p>}
                    </div>
                    <button
                      onClick={() => handleDeleteCV(cv.id)}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-500 hover:bg-red-50 transition"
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
    </div>
  )
}
