import { DashboardStats } from '@/types'

interface DashboardCardsProps {
  stats: DashboardStats
}

interface StatCard {
  label: string
  value: number
  color: string
  bg: string
  icon: string
}

export default function DashboardCards({ stats }: DashboardCardsProps) {
  const cards: StatCard[] = [
    {
      label: 'Total Applications',
      value: stats.total,
      color: 'text-blue-700',
      bg: 'bg-blue-50',
      icon: '📋',
    },
    {
      label: 'Interviews',
      value: stats.interviews,
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      icon: '🎙️',
    },
    {
      label: 'Offers',
      value: stats.offers,
      color: 'text-green-700',
      bg: 'bg-green-50',
      icon: '🎉',
    },
    {
      label: 'Rejected',
      value: stats.rejected,
      color: 'text-red-600',
      bg: 'bg-red-50',
      icon: '✖',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg text-lg ${card.bg}`}>
            {card.icon}
          </div>
          <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          <p className="mt-1 text-sm text-slate-500">{card.label}</p>
        </div>
      ))}
    </div>
  )
}
