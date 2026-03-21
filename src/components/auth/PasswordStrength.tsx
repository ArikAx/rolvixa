'use client'

interface PasswordStrengthProps {
  password: string
}

function getScore(len: number): { score: number; label: string; color: string } {
  if (len === 0) return { score: 0, label: '', color: 'bg-slate-200' }
  if (len < 12) return { score: 1, label: 'Too short', color: 'bg-red-400' }
  if (len < 16) return { score: 2, label: 'Weak', color: 'bg-orange-400' }
  if (len < 20) return { score: 3, label: 'Fair', color: 'bg-yellow-400' }
  if (len < 28) return { score: 4, label: 'Strong', color: 'bg-emerald-400' }
  return { score: 5, label: 'Very strong', color: 'bg-emerald-600' }
}

export default function PasswordStrength({ password }: PasswordStrengthProps) {
  if (!password) return null

  const { score, label, color } = getScore(password.length)
  const bars = 5

  return (
    <div className="mt-2 space-y-1">
      <div className="flex gap-1">
        {Array.from({ length: bars }).map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${i < score ? color : 'bg-slate-200'}`}
          />
        ))}
      </div>
      {label && (
        <p className={`text-xs ${score <= 1 ? 'text-red-500' : score <= 2 ? 'text-orange-500' : score <= 3 ? 'text-yellow-600' : 'text-emerald-600'}`}>
          {label}
          {score >= 2 && score < 4 && ' — use a longer passphrase for better security'}
        </p>
      )}
    </div>
  )
}
