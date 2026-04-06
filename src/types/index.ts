export type ApplicationStatus =
  | 'NEW'
  | 'APPLIED'
  | 'HR'
  | 'INTERVIEW'
  | 'TASK'
  | 'OFFER'
  | 'REJECTED'
  | 'ACCEPTED'
  | 'GHOSTED'
  | 'OTHER'
  | (string & {})

export type ReminderType = 'FOLLOW_UP' | 'INTERVIEW' | 'TASK' | 'MESSAGE' | 'CHECK_IN' | 'CV_UPDATE' | 'GENERAL'
export type NotificationMethod = 'IN_APP' | 'EMAIL' | 'BROWSER' | 'NONE'

export const WORK_TYPES = [
  'Remote',
  'Hybrid',
  'On-site',
  'Contract',
  'Freelance',
  'Part-time',
  'Full-time',
] as const

export const STATUS_OPTIONS: ApplicationStatus[] = [
  'NEW',
  'APPLIED',
  'HR',
  'INTERVIEW',
  'TASK',
  'OFFER',
  'REJECTED',
  'ACCEPTED',
  'GHOSTED',
  'OTHER',
]

export const REMINDER_TYPES: ReminderType[] = ['FOLLOW_UP', 'INTERVIEW', 'TASK', 'MESSAGE', 'CHECK_IN', 'CV_UPDATE', 'GENERAL']

export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  FOLLOW_UP: 'Follow-up',
  INTERVIEW: 'Interview',
  TASK: 'Task deadline',
  MESSAGE: 'Recruiter message',
  CHECK_IN: 'Application check',
  CV_UPDATE: 'CV update',
  GENERAL: 'General',
}

export interface CVVersion {
  id: string
  name: string
  targetRole: string | null
  fileUrl: string
  thumbnailUrl: string | null
  originalFileName: string
  mimeType: string
  fileSize: number
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type Urgency = 'urgent' | 'standard' | 'passive'

export interface Reminder {
  id: string
  userId: string
  applicationId: string | null
  title: string
  type: ReminderType
  dueAt: string
  notes: string | null
  notificationMethod: NotificationMethod
  remindBeforeMinutes: number | null
  urgency: Urgency
  completed: boolean
  completedAt: string | null
  notificationSentAt: string | null
  browserNotifSentAt: string | null
  snoozedUntil: string | null
  createdAt: string
  updatedAt: string
}

export interface Application {
  id: string
  companyName: string
  jobTitle: string
  workType: string
  applicationDate: string | null
  status: ApplicationStatus
  jobLink: string | null
  contactName: string | null
  contactEmail: string | null
  notes: string | null
  location: string | null
  latitude: number | null
  longitude: number | null
  createdAt: string
  updatedAt: string
  cvId: string | null
  cv: CVVersion | null
  reminders?: Reminder[]
}

export interface ApplicationFilters {
  search: string
  workType: string
  status: string
  cvId: string
}

export interface DashboardStats {
  total: number
  interviews: number
  offers: number
  rejected: number
}

// ── Smart Import ─────────────────────────────────────────────────────────────

export type JobSourceType =
  | 'greenhouse'
  | 'lever'
  | 'ashby'
  | 'workday'
  | 'company_site'
  | 'linkedin_manual'
  | 'glassdoor_manual'
  | 'unknown'

export type ExtractionConfidence = 'high' | 'medium' | 'low'

export interface ExtractedJobData {
  jobTitle: string | null
  companyName: string | null
  location: string | null
  workType: string | null
  employmentType: string | null
  seniority: string | null
  salary: string | null
  description: string | null
  skills: string[]
  postedDate: string | null
  jobLink: string
  sourceType: JobSourceType
  extractionConfidence: ExtractionConfidence
  extractionWarnings: string[]
  manualAssistRequired: boolean
  notes: string | null
}

export interface CVEducation {
  institution: string
  degree: string | null
  field: string | null
  startDate: string | null
  endDate: string | null
}

export interface CVWorkExperience {
  company: string
  title: string
  startDate: string | null
  endDate: string | null
  description: string | null
}

export interface CVProject {
  name: string
  description: string | null
  url: string | null
}

export interface ExtractedCVData {
  fullName: string | null
  email: string | null
  phone: string | null
  location: string | null
  linkedInUrl: string | null
  githubUrl: string | null
  portfolioUrl: string | null
  summary: string | null
  skills: string[]
  languages: string[]
  education: CVEducation[]
  workExperience: CVWorkExperience[]
  projects: CVProject[]
  certifications: string[]
  rawText: string
  detectedSections: string[]
  extractionWarnings: string[]
}

export interface JobImportResult {
  success: boolean
  mode: 'auto' | 'manual_assist'
  sourceType: JobSourceType
  data: Partial<ExtractedJobData>
  rawText: string | null
  warnings: string[]
  error: string | null
}

export interface CVImportResult {
  success: boolean
  data: Partial<ExtractedCVData>
  rawText: string
  warnings: string[]
  error: string | null
}
