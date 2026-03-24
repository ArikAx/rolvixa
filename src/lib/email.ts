import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

const APP_URL = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'
const FROM_EMAIL = process.env.FROM_EMAIL ?? 'noreply@jobtracker.app'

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
    'Verify your email — Job Tracker',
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
    'Reset your password — Job Tracker',
    `<p>A password reset was requested for this email address.</p>
     <p>Click the link below to set a new password. It expires in 1 hour and can only be used once.</p>
     <p><a href="${url}">${url}</a></p>
     <p>If you didn't request this, ignore this email. Your password will not change.</p>`
  )
}

export async function sendFeedbackEmail(name: string, email: string, message: string): Promise<void> {
  await sendEmail(
    'arikax.com@gmail.com',
    `Feedback from ${name} — Job Tracker`,
    `<p><strong>Name:</strong> ${name}</p>
     <p><strong>Email:</strong> ${email}</p>
     <p><strong>Message:</strong></p>
     <p style="white-space:pre-wrap">${message}</p>`
  )
}

export async function sendEmailAlreadyRegistered(email: string): Promise<void> {
  const loginUrl = `${APP_URL}/login`
  await sendEmail(
    email,
    'Registration attempt — Job Tracker',
    `<p>Someone tried to register with your email address.</p>
     <p>If that was you, <a href="${loginUrl}">sign in instead</a>.</p>
     <p>If it wasn't you, ignore this email.</p>`
  )
}
