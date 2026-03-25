import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

const APP_URL = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'
const FROM_EMAIL = process.env.FROM_EMAIL ?? 'noreply@rolvixa.app'

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!resend) {
    console.log(`[EMAIL DEV] To: ${to}\nSubject: ${subject}\nBody: ${html}`)
    return
  }

  await resend.emails.send({ from: FROM_EMAIL, to, subject, html })
}

export async function sendVerificationEmail(email: string, name: string | null, token: string): Promise<void> {
  const url = `${APP_URL}/verify-email?token=${token}`
  await sendEmail(
    email,
    'Verify your email — Rolvixa',
    `<p>Hi ${name ?? 'there'},</p>
     <p>Click the link below to verify your email address. It expires in 24 hours.</p>
     <p><a href="${url}">${url}</a></p>
     <p>If you didn't create an account, ignore this email.</p>`
  )
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const url = `${APP_URL}/reset-password?token=${token}`
  await sendEmail(
    email,
    'Reset your password — Rolvixa',
    `<p>A password reset was requested for this email address.</p>
     <p>Click the link below to set a new password. It expires in 1 hour and can only be used once.</p>
     <p><a href="${url}">${url}</a></p>
     <p>If you didn't request this, ignore this email. Your password will not change.</p>`
  )
}

export async function sendFeedbackEmail(name: string, email: string, message: string): Promise<void> {
  await sendEmail(
    'arikax.com@gmail.com',
    `Feedback from ${name} — Rolvixa`,
    `<p><strong>Name:</strong> ${name}</p>
     <p><strong>Email:</strong> ${email}</p>
     <p><strong>Message:</strong></p>
     <p style="white-space:pre-wrap">${message}</p>`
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
  const escapedMessage = message
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

  await sendEmail(
    'arikax.com@gmail.com',
    `[Rolvixa Feedback] ${subject}`,
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <h2 style="color:#7c3aed">New feedback message</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        <tr><td style="padding:6px 0;color:#6b7280;width:100px">From</td><td style="padding:6px 0"><strong>${senderName}</strong> &lt;${senderEmail}&gt;</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Subject</td><td style="padding:6px 0"><strong>${subject}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">User ID</td><td style="padding:6px 0;font-family:monospace;font-size:12px">${userId}</td></tr>
      </table>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;white-space:pre-wrap;font-size:14px;color:#111827">${escapedMessage}</div>
    </div>`
  )
}

export async function sendEmailAlreadyRegistered(email: string): Promise<void> {
  const loginUrl = `${APP_URL}/login`
  await sendEmail(
    email,
    'Registration attempt — Rolvixa',
    `<p>Someone tried to register with your email address.</p>
     <p>If that was you, <a href="${loginUrl}">sign in instead</a>.</p>
     <p>If it wasn't you, ignore this email.</p>`
  )
}
