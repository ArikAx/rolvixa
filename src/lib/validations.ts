import { z } from 'zod'

const STATUS_VALUES = [
  'APPLIED',
  'HR',
  'INTERVIEW',
  'TASK',
  'OFFER',
  'REJECTED',
  'ACCEPTED',
  'GHOSTED',
] as const

// Preprocess helper — coerce empty string to undefined
const emptyToUndefined = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.string().optional()
)

const optionalUrl = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.string().url('Please enter a valid URL').optional()
)

const optionalEmail = z.preprocess(
  (v) => (v === '' || v === null ? undefined : v),
  z.string().email('Please enter a valid email').optional()
)

// ── CV ──────────────────────────────────────────────────────────────────────

export const createCVSchema = z.object({
  name: z.string().min(1, 'CV name is required'),
  targetRole: emptyToUndefined,
  notes: emptyToUndefined,
  fileUrl: z.string().url('Invalid file URL'),
  originalFileName: z.string().min(1, 'File name is required'),
  mimeType: z.string().min(1, 'MIME type is required'),
  fileSize: z.number().positive('File size must be positive'),
})

export type CreateCVInput = z.infer<typeof createCVSchema>

// ── Application ─────────────────────────────────────────────────────────────

export const createApplicationSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  jobTitle: z.string().min(1, 'Job title is required'),
  workType: z.string().min(1, 'Work type is required'),
  applicationDate: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().optional()
  ),
  status: z.enum(STATUS_VALUES).default('APPLIED'),
  jobLink: optionalUrl,
  contactName: emptyToUndefined,
  contactEmail: optionalEmail,
  notes: emptyToUndefined,
  cvId: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().optional()
  ),
})

export const updateApplicationSchema = createApplicationSchema.partial()

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>
