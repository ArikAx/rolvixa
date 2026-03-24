'use client'

import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import { Application } from '@/types'
import AppShell from '@/components/AppShell'

const STATUS_COLORS: Record<string, string> = {
  APPLIED: 'hsl(213 94% 55%)',
  HR: 'hsl(262 72% 57%)',
  INTERVIEW: 'hsl(262 72% 57%)',
  TASK: 'hsl(38 92% 50%)',
  OFFER: 'hsl(142 72% 42%)',
  REJECTED: 'hsl(0 84% 60%)',
  ACCEPTED: 'hsl(142 72% 42%)',
  GHOSTED: 'hsl(220 12% 52%)',
}

const STATUS_LABELS: Record<string, string> = {
  APPLIED: 'Applied', HR: 'HR Screen', INTERVIEW: 'Interview',
  TASK: 'Task', OFFER: 'Offer', REJECTED: 'Rejected',
  ACCEPTED: 'Accepted', GHOSTED: 'Ghosted',
}

interface Props {
  applications: Application[]
  userName: string
}

export default function AnalyticsPageClient({ applications, userName }: Props) {
  const { weeklyData, statusData, interviewRate, offerRate, responseRate, responsed } = useMemo(() => {
    const now = new Date()
    const statusCounts: Record<string, number> = {}
    const weeklyCounts: Record<string, number> = {}

    for (const app of applications) {
      statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1
      const d = new Date(app.createdAt)
      // Get week start (Monday)
      const day = d.getDay()
      const diff = d.getDate() - day + (day === 0 ? -6 : 1)
      const weekStart = new Date(d)
      weekStart.setDate(diff)
      weekStart.setHours(0, 0, 0, 0)
      const key = weekStart.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })
      weeklyCounts[key] = (weeklyCounts[key] ?? 0) + 1
    }

    // Last 5 weeks
    const weeklyData: { week: string; apps: number }[] = []
    for (let i = 4; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i * 7)
      const day = d.getDay()
      const diff = d.getDate() - day + (day === 0 ? -6 : 1)
      d.setDate(diff)
      d.setHours(0, 0, 0, 0)
      const key = d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' })
      weeklyData.push({ week: key, apps: weeklyCounts[key] ?? 0 })
    }

    const statusData = Object.entries(statusCounts)
      .map(([status, value]) => ({
        name: STATUS_LABELS[status] ?? status,
        value,
        color: STATUS_COLORS[status] ?? 'hsl(220 12% 52%)',
      }))
      .sort((a, b) => b.value - a.value)

    const total = applications.length
    const interviews = statusCounts['INTERVIEW'] ?? 0
    const offers = (statusCounts['OFFER'] ?? 0) + (statusCounts['ACCEPTED'] ?? 0)
    const responded = total - (statusCounts['APPLIED'] ?? 0) - (statusCounts['GHOSTED'] ?? 0)

    const interviewRate = total > 0 ? Math.round((interviews / total) * 100) : 0
    const offerRate = total > 0 ? Math.round((offers / total) * 100) : 0
    const responseRate = total > 0 ? Math.round((responded / total) * 100) : 0
    const avgPerWeek = weeklyData.length > 0
      ? (weeklyData.reduce((s, w) => s + w.apps, 0) / weeklyData.filter(w => w.apps > 0).length || 0).toFixed(1)
      : '0'

    return { weeklyData, statusData, interviewRate, offerRate, responseRate, responsed: responded, avgPerWeek }
  }, [applications])

  const total = applications.length

  if (total === 0) {
    return (
      <AppShell userName={userName}>
        <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Your job search at a glance</p>
          </div>
          <div className="rounded-2xl border border-dashed border-border bg-card py-16 text-center">
            <p className="text-base font-semibold text-foreground">No data yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add applications to see your analytics</p>
          </div>
        </div>
      </AppShell>
    )
  }

  const statsCards = [
    { label: 'Total Applications', value: total.toString(), sub: `${applications.length} tracked` },
    { label: 'Interview rate', value: `${interviewRate}%`, sub: 'of total applications' },
    { label: 'Offer rate', value: `${offerRate}%`, sub: 'of total applications' },
  ]

  const totalForPie = statusData.reduce((s, d) => s + d.value, 0)

  return (
    <AppShell userName={userName}>
      <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Your job search at a glance</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {statsCards.map((s) => (
            <div key={s.label} className="bg-card rounded-2xl border border-border shadow-card p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{s.label}</p>
              <p className="text-3xl font-bold text-foreground mt-1">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="flex flex-col lg:flex-row gap-5">

          {/* Bar chart */}
          <div className="flex-1 bg-card rounded-2xl border border-border shadow-card p-5">
            <h2 className="text-base font-semibold text-foreground mb-4">Applications per Week</h2>
            <div>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={weeklyData} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 92%)" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(220 12% 52%)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(220 12% 52%)' }} axisLine={false} tickLine={false} width={24} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(0 0% 100%)',
                      border: '1px solid hsl(220 20% 89%)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    cursor={{ fill: 'hsl(262 72% 57% / 0.06)', radius: 8 }}
                  />
                  <Bar dataKey="apps" fill="hsl(262 72% 57%)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right charts */}
          <div className="lg:w-[280px] flex flex-col gap-4">

            {/* Donut */}
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h2 className="text-sm font-semibold text-foreground mb-4">Application Status</h2>
              <div className="flex items-center gap-4">
                <div className="w-[120px] h-[120px] shrink-0">
                  <PieChart width={120} height={120}>
                    <Pie
                      data={statusData}
                      cx={55} cy={55}
                      innerRadius={34} outerRadius={52}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </div>
                <div className="flex-1 space-y-2">
                  {statusData.slice(0, 5).map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-xs text-muted-foreground">{item.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-foreground">
                        {Math.round((item.value / totalForPie) * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Response rate */}
            <div className="bg-card rounded-2xl border border-border shadow-card p-5">
              <h2 className="text-sm font-semibold text-foreground mb-3">Response Rate</h2>
              <div className="flex items-end gap-2 mb-3">
                <span className="text-3xl font-bold text-foreground">{responseRate}%</span>
                <span className="text-xs text-status-offer mb-1.5">responses received</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full gradient-primary rounded-full" style={{ width: `${responseRate}%` }} />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {responsed} of {total} applications received a response
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
