import { ReminderType } from '@/types'

export interface ReminderPreset {
  label: string
  type: ReminderType
  titleTemplate: string  // {company} will be replaced
  daysOffset: number     // 0=today, 1=tomorrow, etc.
  hourOfDay: number      // e.g. 9 for 9am, 17 for 5pm
}

export const STATUS_PRESETS: Partial<Record<string, ReminderPreset[]>> = {
  APPLIED: [
    { label: 'Follow up in 5 days', type: 'FOLLOW_UP', titleTemplate: 'Follow up with {company}', daysOffset: 5, hourOfDay: 10 },
  ],
  HR: [
    { label: 'Message recruiter in 2 days', type: 'MESSAGE', titleTemplate: 'Message recruiter at {company}', daysOffset: 2, hourOfDay: 10 },
  ],
  INTERVIEW: [
    { label: 'Interview prep tomorrow', type: 'INTERVIEW', titleTemplate: 'Interview prep for {company}', daysOffset: 1, hourOfDay: 9 },
  ],
  TASK: [
    { label: 'Task due today', type: 'TASK', titleTemplate: 'Complete task for {company}', daysOffset: 0, hourOfDay: 17 },
  ],
  OFFER: [
    { label: 'Review offer in 2 days', type: 'CHECK_IN', titleTemplate: 'Review offer from {company}', daysOffset: 2, hourOfDay: 10 },
  ],
}

/**
 * @description Builds an ISO due-at timestamp for a preset, offsetting today's date by the given number of days and pinning the wall-clock hour.
 * @param {number} daysOffset - Days from today (0 = today, 1 = tomorrow, ...).
 * @param {number} hourOfDay - Hour to pin in local time, with minutes/seconds zeroed out.
 * @returns {string} ISO 8601 timestamp suitable for sending to the API.
 */
export function buildPresetDueAt(daysOffset: number, hourOfDay: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  d.setHours(hourOfDay, 0, 0, 0)
  return d.toISOString()
}

/**
 * @description Substitutes the `{company}` placeholder in a preset's title template with an actual company name.
 * @param {string} template - Title template containing `{company}` (e.g. "Follow up with {company}").
 * @param {string} company - Company name to substitute in.
 * @returns {string} Filled-in reminder title.
 */
export function buildPresetTitle(template: string, company: string): string {
  return template.replace('{company}', company)
}

/**
 * @description Looks up the suggested reminder presets for a given application status.
 * @param {string} status - Application status code (e.g. "APPLIED", "INTERVIEW").
 * @returns {ReminderPreset[]} Matching preset list, or an empty array when none are defined.
 */
export function getPresetsForStatus(status: string): ReminderPreset[] {
  return STATUS_PRESETS[status] ?? []
}
