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

export function buildPresetDueAt(daysOffset: number, hourOfDay: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysOffset)
  d.setHours(hourOfDay, 0, 0, 0)
  return d.toISOString()
}

export function buildPresetTitle(template: string, company: string): string {
  return template.replace('{company}', company)
}

export function getPresetsForStatus(status: string): ReminderPreset[] {
  return STATUS_PRESETS[status] ?? []
}
