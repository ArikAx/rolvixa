// Shared notification classification logic
// Used by: cron email route, browser notification hook, reminder UI

export type Urgency = 'urgent' | 'standard' | 'passive'

/**
 * @description Classifies a reminder into an urgency band that drives email and browser-notification routing decisions.
 * @param {string} type - Reminder type code (INTERVIEW, TASK, MESSAGE, etc.).
 * @param {Date} dueAt - Reminder due timestamp; "timed" status (vs end-of-day fallback) influences classification.
 * @returns {Urgency} One of `"urgent"`, `"standard"`, or `"passive"`.
 */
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

/**
 * @description Reports whether a due date has a real user-chosen time (vs. the 23:59 UTC "no specific time" fallback).
 * @param {Date} dueAt - Reminder due timestamp.
 * @returns {boolean} `true` if the time is anything other than 23:59 UTC.
 */
// True when user set a real time (not the 23:59 "no time" fallback)
export function hasSpecificTime(dueAt: Date): boolean {
  const h = dueAt.getUTCHours()
  const m = dueAt.getUTCMinutes()
  return !(h === 23 && m === 59)
}

/**
 * @description Decides whether a reminder is important enough to fire a browser push notification (urgent or standard urgency).
 * @param {string} type - Reminder type code.
 * @param {Date} dueAt - Reminder due timestamp.
 * @returns {boolean} `true` when a browser notification should be shown.
 */
// Should this reminder trigger a browser notification?
export function shouldBrowserNotify(type: string, dueAt: Date): boolean {
  const u = classifyUrgency(type, dueAt)
  return u === 'urgent' || u === 'standard'
}

/**
 * @description Decides whether a reminder warrants its own email instead of being bundled into the daily digest.
 * @param {string} type - Reminder type code.
 * @param {Date} dueAt - Reminder due timestamp.
 * @returns {boolean} `true` when the reminder is urgent and should get an individual email.
 */
// Should this reminder get an individual email (vs digest)?
export function shouldIndividualEmail(type: string, dueAt: Date): boolean {
  return classifyUrgency(type, dueAt) === 'urgent'
}

/**
 * @description Reports whether a reminder qualifies for an "Add to Calendar" link (timed INTERVIEW or TASK).
 * @param {string} type - Reminder type code.
 * @param {Date} dueAt - Reminder due timestamp.
 * @returns {boolean} `true` when the reminder has a real time and is INTERVIEW or TASK.
 */
// Is this reminder eligible for "Add to Calendar"?
export function isCalendarEligible(type: string, dueAt: Date): boolean {
  if (!hasSpecificTime(dueAt)) return false
  return type === 'INTERVIEW' || type === 'TASK'
}

/**
 * @description Builds short, action-oriented heading + body strings for a browser/system notification, including company context and a relative time hint when within an hour.
 * @param {string} title - Reminder title (used as the body when no relative-time phrasing applies).
 * @param {string} type - Reminder type code, used to pick the wording template.
 * @param {Date} dueAt - Reminder due timestamp; the difference from "now" drives the body wording.
 * @param {string | null | undefined} [company] - Optional company name appended as " with {company}" when present.
 * @returns {{ heading: string, body: string }} Notification heading and body strings.
 */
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
