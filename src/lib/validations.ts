import { z } from 'zod'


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
  thumbnailUrl: z.string().url('Invalid thumbnail URL').optional(),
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
  status: z.string().min(1, 'Status is required').max(100).default('NEW'),
  jobLink: optionalUrl,
  contactName: emptyToUndefined,
  contactEmail: optionalEmail,
  notes: emptyToUndefined,
  location: z.preprocess(
    (v) => (v === '' ? null : v),
    z.string().nullable().optional()
  ),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  cvId: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().optional()
  ),
})

export const updateApplicationSchema = createApplicationSchema.partial()

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>

// ── Reminder ─────────────────────────────────────────────────────────────────

const REMINDER_TYPE_VALUES = ['FOLLOW_UP', 'INTERVIEW', 'TASK', 'MESSAGE', 'CHECK_IN', 'CV_UPDATE', 'GENERAL'] as const
const NOTIFICATION_METHOD_VALUES = ['IN_APP', 'EMAIL', 'BROWSER', 'NONE'] as const

export const createReminderSchema = z.object({
  applicationId: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().optional()
  ),
  title: z.string().min(1, 'Title is required').max(200),
  type: z.enum(REMINDER_TYPE_VALUES).default('GENERAL'),
  dueAt: z.string().min(1, 'Due date is required'),
  notes: emptyToUndefined,
  notificationMethod: z.enum(NOTIFICATION_METHOD_VALUES).default('IN_APP'),
  remindBeforeMinutes: z.number().int().positive().optional().nullable(),
  completed: z.boolean().optional(),
})

export const updateReminderSchema = createReminderSchema.partial()

export type CreateReminderInput = z.infer<typeof createReminderSchema>
export type UpdateReminderInput = z.infer<typeof updateReminderSchema>

// ── Auth ─────────────────────────────────────────────────────────────────────

export const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address').transform(s => s.toLowerCase().trim()),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

export const loginSchema = z.object({
  email: z.string().email().transform(s => s.toLowerCase().trim()),
  password: z.string().min(1),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').transform(s => s.toLowerCase().trim()),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})

export const mfaVerifySchema = z.object({
  code: z.string().min(1, 'Code is required'),
  isRecovery: z.boolean().optional().default(false),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type MfaVerifyInput = z.infer<typeof mfaVerifySchema>

// ── Smart Import ─────────────────────────────────────────────────────────────

export const jobLinkImportSchema = z.object({
  url: z
    .string()
    .min(1, 'URL is required')
    .url('Please enter a valid URL')
    .refine(
      (u) => u.startsWith('http://') || u.startsWith('https://'),
      'Only HTTP and HTTPS URLs are supported'
    ),
})

export const jobTextImportSchema = z.object({
  rawText: z.string().min(1, 'Job description text is required').max(50000),
  url: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().url('Please enter a valid URL').optional()
  ),
  sourceType: z.string().optional(),
})

export const cvPdfImportSchema = z.object({
  fileUrl: z.string().url('Invalid file URL'),
})

export type JobLinkImportInput = z.infer<typeof jobLinkImportSchema>
export type JobTextImportInput = z.infer<typeof jobTextImportSchema>
export type CvPdfImportInput = z.infer<typeof cvPdfImportSchema>
