const BADGE_STYLES: Record<string, string> = {
  NEW:       'bg-status-new-bg text-status-new',
  APPLIED:   'bg-status-applied-bg text-status-applied',
  HR:        'bg-status-hr-bg text-status-hr',
  INTERVIEW: 'bg-status-interview-bg text-status-interview',
  TASK:      'bg-status-task-bg text-status-task',
  OFFER:     'bg-status-offer-bg text-status-offer',
  REJECTED:  'bg-status-rejected-bg text-status-rejected',
  ACCEPTED:  'bg-status-accepted-bg text-status-accepted',
  GHOSTED:   'bg-status-ghosted-bg text-status-ghosted',
  OTHER:     'bg-muted text-muted-foreground',
}

const LABELS: Record<string, string> = {
  NEW:       'New',
  APPLIED:   'Applied',
  HR:        'HR Screen',
  INTERVIEW: 'Interview',
  TASK:      'Task',
  OFFER:     'Offer',
  REJECTED:  'Rejected',
  ACCEPTED:  'Accepted',
  GHOSTED:   'Ghosted',
  OTHER:     'Other',
}

interface StatusBadgeProps {
  status: string
  size?: 'sm' | 'md'
}

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const base = BADGE_STYLES[status] ?? 'bg-muted text-muted-foreground'
  const padding = size === 'md' ? 'px-3 py-1 text-sm' : 'px-2.5 py-0.5 text-xs'

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${padding} ${base}`}>
      {LABELS[status] ?? status}
    </span>
  )
}
