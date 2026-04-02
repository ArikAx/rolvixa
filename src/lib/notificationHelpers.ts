// Shared notification classification logic
// Used by: cron email route, browser notification hook, reminder UI

export type Urgency = 'urgent' | 'standard' | 'passive'

// urgent:   interview, timed tasks — deserve individual email + browser notif
// standard: timed recruiter messages — browser notif ok, digest for email
// passive:  follow-up, check-in, CV update, general — in-app / digest only
export function classifyUrgency(type: string, dueAt: Date): Urgency {
  const timed = hasSpecificTime(dueAt)

  if (type === 'INTERVIEW') return 'urgent'
  if (type === 'TASK' && timed) return 'urgent'
  if (type === 'MESSAGE' && timed) return 'standard'

  return 'passive'
}

// True when user set a real time (not the 23:59 "no time" fallback)
export function hasSpecificTime(dueAt: Date): boolean {
  const h = dueAt.getUTCHours()
  const m = dueAt.getUTCMinutes()
  return !(h === 23 && m === 59)
}

// Should this reminder trigger a browser notification?
export function shouldBrowserNotify(type: string, dueAt: Date): boolean {
  const u = classifyUrgency(type, dueAt)
  return u === 'urgent' || u === 'standard'
}

// Should this reminder get an individual email (vs digest)?
export function shouldIndividualEmail(type: string, dueAt: Date): boolean {
  return classifyUrgency(type, dueAt) === 'urgent'
}

// Is this reminder eligible for "Add to Calendar"?
export function isCalendarEligible(type: string, dueAt: Date): boolean {
  if (!hasSpecificTime(dueAt)) return false
  return type === 'INTERVIEW' || type === 'TASK'
}

// Build notification body text — short, action-based, company-focused
export function notificationBody(title: string, type: string, dueAt: Date, company?: string | null): {
  heading: string
  body: string
} {
  const timed = hasSpecificTime(dueAt)
  const h = dueAt.getUTCHours()
  const m = dueAt.getUTCMinutes()
  const timeStr = timed ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` : ''

  const companyStr = company ? ` with ${company}` : ''

  const now = new Date()
  const diffMin = Math.round((dueAt.getTime() - now.getTime()) / 60000)

  let body: string

  if (diffMin <= 0) {
    body = type === 'INTERVIEW'
      ? `Interview${companyStr} starts now`
      : type === 'TASK'
        ? `${title} — due now`
        : `${title}${companyStr} starts now`
  } else if (diffMin <= 60) {
    body = type === 'INTERVIEW'
      ? `Interview${companyStr} in ${diffMin} minutes`
      : `${title}${companyStr} in ${diffMin} minutes`
  } else if (timed) {
    body = type === 'TASK'
      ? `${title} by ${timeStr}`
      : `${title}${companyStr} at ${timeStr}`
  } else {
    body = title
  }

  return { heading: 'Rolvixa', body }
}
