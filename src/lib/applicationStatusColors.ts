/**
 * Centralized color mapping for application statuses, used by the map markers
 * and legend. Colors are tuned to remain readable on a light map background.
 */

export interface StatusColor {
  bg: string
  ring: string
  label: string
}

export const STATUS_COLORS: Record<string, StatusColor> = {
  NEW:       { bg: '#3b82f6', ring: '#1d4ed8', label: 'New' },
  APPLIED:   { bg: '#3b82f6', ring: '#1d4ed8', label: 'Applied' },
  HR:        { bg: '#3b82f6', ring: '#1d4ed8', label: 'HR' },
  INTERVIEW: { bg: '#a855f7', ring: '#7e22ce', label: 'Interview' },
  TASK:      { bg: '#eab308', ring: '#a16207', label: 'Task' },
  OFFER:     { bg: '#10b981', ring: '#047857', label: 'Offer' },
  ACCEPTED:  { bg: '#10b981', ring: '#047857', label: 'Accepted' },
  REJECTED:  { bg: '#ef4444', ring: '#b91c1c', label: 'Rejected' },
  GHOSTED:   { bg: '#6b7280', ring: '#374151', label: 'Ghosted' },
  OTHER:     { bg: '#6b7280', ring: '#374151', label: 'Other' },
}

/**
 * @description Looks up the color triple for a given application status, falling back to OTHER for unknown values.
 * @param {string} status - Application status code (e.g. "APPLIED", "INTERVIEW").
 * @returns {StatusColor} The matching color descriptor, or the OTHER fallback.
 */
export function colorForStatus(status: string): StatusColor {
  return STATUS_COLORS[status] ?? STATUS_COLORS.OTHER
}

/**
 * @description Returns true when the status represents an in-progress application (not a terminal state).
 * @param {string} status - Application status code to evaluate.
 * @returns {boolean} `true` if the status is not REJECTED, GHOSTED, or ACCEPTED.
 */
export function isActiveStatus(status: string): boolean {
  return status !== 'REJECTED' && status !== 'GHOSTED' && status !== 'ACCEPTED'
}

/** Legend entries — one row per visual color, deduplicated. */
export const LEGEND_ENTRIES: Array<{ label: string; color: string }> = [
  { label: 'Applied',   color: '#3b82f6' },
  { label: 'Interview', color: '#a855f7' },
  { label: 'Task',      color: '#eab308' },
  { label: 'Offer',     color: '#10b981' },
  { label: 'Rejected',  color: '#ef4444' },
  { label: 'Ghosted',   color: '#6b7280' },
]
