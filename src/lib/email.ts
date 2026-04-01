import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

const APP_URL  = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'
const APP_NAME = 'Rolvixa'
const FROM_EMAIL = process.env.FROM_EMAIL ?? 'noreply@rolvixa.app'

// ─── Base template ────────────────────────────────────────────────────────────

function htmlTemplate(body: string, footer: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${APP_NAME}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

        <!-- Logo -->
        <tr><td style="padding-bottom:24px;text-align:center;">
          <span style="font-size:22px;font-weight:700;color:#111827;">${APP_NAME}</span>
        </td></tr>

        <!-- Card -->
        <tr><td style="background:#ffffff;border-radius:12px;padding:40px 36px;border:1px solid #e5e7eb;">
          ${body}
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:20px 0;text-align:center;font-size:12px;color:#9ca3af;line-height:1.6;">
          ${footer}
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function ctaButton(url: string, label: string): string {
  return `<div style="text-align:center;margin:28px 0;">
    <a href="${url}"
       style="display:inline-block;background:#7c3aed;color:#ffffff;font-size:15px;font-weight:600;
              text-decoration:none;padding:13px 32px;border-radius:8px;letter-spacing:0.01em;">
      ${label}
    </a>
  </div>
  <p style="margin:0;text-align:center;font-size:12px;color:#9ca3af;">
    Or copy this link:<br/>
    <a href="${url}" style="color:#7c3aed;word-break:break-all;">${url}</a>
  </p>`
}

function textBase(body: string, footer: string): string {
  return `${APP_NAME}\n\n${body}\n\n---\n${footer}`
}

// ─── Core sender ──────────────────────────────────────────────────────────────

async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  if (!resend) {
    console.log(`[EMAIL DEV] To: ${to}\nSubject: ${subject}\n\n${text}`)
    return
  }
  await resend.emails.send({ from: FROM_EMAIL, to, subject, html, text })
}

// ─── Verification email ───────────────────────────────────────────────────────

export async function sendVerificationEmail(email: string, name: string | null, token: string): Promise<void> {
  const url  = `${APP_URL}/verify-email?token=${token}`
  const hi   = name ? `Hi ${name},` : 'Hi,'

  const html = htmlTemplate(
    `<p style="margin:0 0 8px;font-size:20px;font-weight:700;color:#111827;">Confirm your email address</p>
     <p style="margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.6;">${hi}<br/>
     Click the button below to verify your email address and activate your ${APP_NAME} account.
     This link expires in <strong>30 minutes</strong>.</p>
     ${ctaButton(url, 'Verify email address')}`,
    `You received this because an account was created with this email address.<br/>
     If you didn't sign up, you can safely ignore this email.`
  )

  const text = textBase(
    `${hi}\n\nConfirm your email address\n\nClick the link below to verify your email and activate your account.\nThis link expires in 30 minutes.\n\n${url}`,
    `You received this because an account was created with this email address.\nIf you didn't sign up, ignore this email.`
  )

  await sendEmail(email, `Confirm your ${APP_NAME} account`, html, text)
}

// ─── Password reset ───────────────────────────────────────────────────────────

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const url = `${APP_URL}/reset-password?token=${token}`

  const html = htmlTemplate(
    `<p style="margin:0 0 8px;font-size:20px;font-weight:700;color:#111827;">Reset your password</p>
     <p style="margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.6;">
     We received a request to reset the password for your ${APP_NAME} account.<br/>
     Click the button below to set a new password. This link expires in <strong>1 hour</strong> and can only be used once.</p>
     ${ctaButton(url, 'Reset password')}`,
    `If you didn't request a password reset, ignore this email — your password will not change.<br/>
     For security questions, contact us at support@rolvixa.app`
  )

  const text = textBase(
    `Reset your password\n\nWe received a request to reset your ${APP_NAME} password.\nThis link expires in 1 hour and can only be used once.\n\n${url}\n\nIf you didn't request this, ignore this email.`,
    `For security questions, contact support@rolvixa.app`
  )

  await sendEmail(email, `Reset your ${APP_NAME} password`, html, text)
}

// ─── Already registered ───────────────────────────────────────────────────────

export async function sendEmailAlreadyRegistered(email: string): Promise<void> {
  const loginUrl = `${APP_URL}/login`
  const resetUrl = `${APP_URL}/forgot-password`

  const html = htmlTemplate(
    `<p style="margin:0 0 8px;font-size:20px;font-weight:700;color:#111827;">Account already exists</p>
     <p style="margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.6;">
     Someone tried to create a new ${APP_NAME} account using this email address,
     but an account already exists for it.</p>
     ${ctaButton(loginUrl, 'Sign in to your account')}
     <p style="margin:24px 0 0;text-align:center;font-size:13px;color:#6b7280;">
       Forgot your password? <a href="${resetUrl}" style="color:#7c3aed;">Reset it here</a>
     </p>`,
    `If you didn't attempt to sign up, someone else may have entered your address by mistake.<br/>No changes were made to your account.`
  )

  const text = textBase(
    `Account already exists\n\nSomeone tried to register at ${APP_NAME} using this email, but an account already exists.\n\nSign in: ${loginUrl}\nForgot password: ${resetUrl}\n\nIf you didn't attempt this, ignore this email.`,
    `No changes were made to your account.`
  )

  await sendEmail(email, `${APP_NAME}: sign-in attempt on your account`, html, text)
}

// ─── Feedback notification (internal) ────────────────────────────────────────

export async function sendFeedbackEmail(name: string, email: string, message: string): Promise<void> {
  const escaped = message.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  await sendEmail(
    'arikax.com@gmail.com',
    `Feedback from ${name}`,
    `<p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p style="white-space:pre-wrap">${escaped}</p>`,
    `From: ${name} <${email}>\n\n${message}`
  )
}

export async function sendFeedbackNotification(opts: {
  senderName:  string
  senderEmail: string
  subject:     string
  message:     string
  userId:      string
}): Promise<void> {
  const { senderName, senderEmail, subject, message, userId } = opts
  const escaped = message.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

  const html = `<div style="font-family:sans-serif;max-width:600px;margin:0 auto">
    <h2 style="color:#7c3aed">New feedback message</h2>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
      <tr><td style="padding:6px 0;color:#6b7280;width:100px">From</td><td style="padding:6px 0"><strong>${senderName}</strong> &lt;${senderEmail}&gt;</td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">Subject</td><td style="padding:6px 0"><strong>${subject}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#6b7280">User ID</td><td style="padding:6px 0;font-family:monospace;font-size:12px">${userId}</td></tr>
    </table>
    <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;white-space:pre-wrap;font-size:14px;color:#111827">${escaped}</div>
  </div>`

  const text = `New feedback from ${senderName} <${senderEmail}>\nSubject: ${subject}\nUser ID: ${userId}\n\n${message}`

  await sendEmail('arikax.com@gmail.com', `[${APP_NAME} Feedback] ${subject}`, html, text)
}

// ─── Reminder notification ────────────────────────────────────────────────────

const REMINDER_TYPE_LABELS: Record<string, string> = {
  FOLLOW_UP: 'Follow-up',
  INTERVIEW: 'Interview',
  TASK: 'Task',
  MESSAGE: 'Message',
  CHECK_IN: 'Check-in',
  CV_UPDATE: 'CV Update',
  GENERAL: 'General',
}

export async function sendReminderEmail(opts: {
  to: string
  name: string | null
  title: string
  type: string
  dueAt: Date
  notes: string | null
  application: { companyName: string; jobTitle: string } | null
}): Promise<void> {
  const { to, name, title, type, dueAt, notes, application } = opts
  const hi = name ? `Hi ${name},` : 'Hi,'
  const typeLabel = REMINDER_TYPE_LABELS[type] ?? 'Reminder'
  const remindersUrl = `${APP_URL}/reminders`

  const dueFmt = dueAt.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const h = dueAt.getUTCHours(); const m = dueAt.getUTCMinutes()
  const timeFmt = (h !== 23 || m !== 59) ? ` at ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}` : ''

  const appLine = application
    ? `<tr><td style="padding:4px 0;color:#6b7280;font-size:13px;width:90px">Application</td><td style="padding:4px 0;font-size:13px">${application.companyName} — ${application.jobTitle}</td></tr>`
    : ''
  const notesLine = notes
    ? `<tr><td style="padding:4px 0;color:#6b7280;font-size:13px;vertical-align:top">Notes</td><td style="padding:4px 0;font-size:13px;white-space:pre-wrap">${notes.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</td></tr>`
    : ''

  const html = htmlTemplate(
    `<p style="margin:0 0 8px;font-size:20px;font-weight:700;color:#111827;">Reminder: ${title.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</p>
     <p style="margin:0 0 20px;font-size:15px;color:#4b5563;line-height:1.6;">${hi}<br/>
     You have a <strong>${typeLabel}</strong> reminder due <strong>${dueFmt}${timeFmt}</strong>.</p>
     <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
       ${appLine}
       ${notesLine}
     </table>
     ${ctaButton(remindersUrl, 'View Reminders')}`,
    `To manage your reminder preferences, visit your account settings.<br/>
     <a href="${APP_URL}/account/security" style="color:#7c3aed;">Notification settings</a>`
  )

  const appTextLine = application ? `\nApplication: ${application.companyName} — ${application.jobTitle}` : ''
  const notesTextLine = notes ? `\nNotes: ${notes}` : ''
  const text = textBase(
    `${hi}\n\nReminder: ${title}\n\nType: ${typeLabel}\nDue: ${dueFmt}${timeFmt}${appTextLine}${notesTextLine}\n\n${remindersUrl}`,
    `To turn off reminder emails, visit ${APP_URL}/account/security`
  )

  await sendEmail(to, `Reminder: ${title}`, html, text)
}
