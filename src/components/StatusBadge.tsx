const BADGE_STYLES: Record<string, string> = {
  NEW: 'bg-sky-50 text-sky-700 ring-sky-200',
  APPLIED: 'bg-blue-50 text-blue-700 ring-blue-200',
  HR: 'bg-violet-50 text-violet-700 ring-violet-200',
  INTERVIEW: 'bg-amber-50 text-amber-700 ring-amber-200',
  TASK: 'bg-orange-50 text-orange-700 ring-orange-200',
  OFFER: 'bg-green-50 text-green-700 ring-green-200',
  REJECTED: 'bg-red-50 text-red-600 ring-red-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  GHOSTED: 'bg-slate-100 text-slate-500 ring-slate-200',
  OTHER: 'bg-slate-100 text-slate-600 ring-slate-200',
}

const LABELS: Record<string, string> = {
  NEW: 'New',
  APPLIED: 'Applied',
  HR: 'HR Screen',
  INTERVIEW: 'Interview',
  TASK: 'Task',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
  ACCEPTED: 'Accepted',
  GHOSTED: 'Ghosted',
  OTHER: 'Other',
}

interface StatusBadgeProps {
  status: string
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const base = BADGE_STYLES[status] ?? 'bg-slate-100 text-slate-600 ring-slate-200'
  const padding = size === 'md' ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ring-1 ring-inset ${padding} ${base}`}
    >
      {LABELS[status] ?? status}
    </span>
  )
}
