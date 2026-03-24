'use client'

import { useMemo } from 'react'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
} from 'recharts'
import { Application } from '@/types'

interface AnalyticsSectionProps {
  applications: Application[]
}

const STATUS_COLORS: Record<string, string> = {
  APPLIED: '#3b82f6',
  HR: '#7c3aed',
  INTERVIEW: '#f59e0b',
  TASK: '#f97316',
  OFFER: '#22c55e',
  REJECTED: '#ef4444',
  ACCEPTED: '#10b981',
  GHOSTED: '#94a3b8',
}

const STATUS_LABELS: Record<string, string> = {
  APPLIED: 'Applied',
  HR: 'HR Screen',
  INTERVIEW: 'Interview',
  TASK: 'Task',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
  ACCEPTED: 'Accepted',
  GHOSTED: 'Ghosted',
}

export default function AnalyticsSection({ applications }: AnalyticsSectionProps) {
  const { statusData, workTypeData, timelineData } = useMemo(() => {
    const statusCounts: Record<string, number> = {}
    const workTypeCounts: Record<string, number> = {}
    const monthlyCounts: Record<string, number> = {}

    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

    for (const app of applications) {
      statusCounts[app.status] = (statusCounts[app.status] ?? 0) + 1
      workTypeCounts[app.workType] = (workTypeCounts[app.workType] ?? 0) + 1

      const date = new Date(app.createdAt)
      if (date >= sixMonthsAgo) {
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        monthlyCounts[key] = (monthlyCounts[key] ?? 0) + 1
      }
    }

    const statusData = (Object.keys(statusCounts) as string[])
      .map((status) => ({ name: STATUS_LABELS[status], value: statusCounts[status]!, color: STATUS_COLORS[status] }))
      .sort((a, b) => b.value - a.value)

    const workTypeData = Object.entries(workTypeCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)

    const timelineData: { month: string; applications: number }[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
      timelineData.push({ month: label, applications: monthlyCounts[key] ?? 0 })
    }

    return { statusData, workTypeData, timelineData }
  }, [applications])

  if (applications.length < 3) return null

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold text-foreground">Analytics</h2>
      </div>
      <div className="p-5">
        <div className="grid gap-8 sm:grid-cols-2">
          {/* Status distribution */}
          <div>
            <p className="mb-3 text-sm font-medium text-muted-foreground">Status Distribution</p>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {statusData.map((s) => (
                <div key={s.name} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-xs text-muted-foreground">{s.name} ({s.value})</span>
                </div>
              ))}
            </div>
          </div>

          {/* Work type breakdown */}
          <div>
            <p className="mb-3 text-sm font-medium text-muted-foreground">By Work Type</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={workTypeData} layout="vertical" margin={{ left: 8, right: 8 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={72} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="value" fill="hsl(262 72% 57%)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Applications over time */}
          <div className="sm:col-span-2">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Applications Over Time (Last 6 Months)</p>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={timelineData}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line
                  type="monotone"
                  dataKey="applications"
                  stroke="hsl(262 72% 57%)"
                  strokeWidth={2}
                  dot={{ r: 4, fill: 'hsl(262 72% 57%)' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
