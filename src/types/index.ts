export type ApplicationStatus =
  | 'APPLIED'
  | 'HR'
  | 'INTERVIEW'
  | 'TASK'
  | 'OFFER'
  | 'REJECTED'
  | 'ACCEPTED'
  | 'GHOSTED'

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
  'APPLIED',
  'HR',
  'INTERVIEW',
  'TASK',
  'OFFER',
  'REJECTED',
  'ACCEPTED',
  'GHOSTED',
]

export interface CVVersion {
  id: string
  name: string
  targetRole: string | null
  fileUrl: string
  originalFileName: string
  mimeType: string
  fileSize: number
  notes: string | null
  createdAt: string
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
  createdAt: string
  updatedAt: string
  cvId: string | null
  cv: CVVersion | null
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
