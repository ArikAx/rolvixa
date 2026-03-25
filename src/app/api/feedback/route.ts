import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, logSecurityEvent, getClientIp } from '@/lib/security'
import { sendFeedbackNotification } from '@/lib/email'

const db = prisma as any

// ── Validation schema ─────────────────────────────────────────────────────────
const feedbackSchema = z.object({
  email:          z.string().email('Invalid email').max(254),
  subject:        z.string().min(1, 'Subject is required').max(120, 'Subject too long'),
  message:        z.string().min(10, 'Message too short').max(2000, 'Message too long'),
  turnstileToken: z.string().min(1, 'CAPTCHA token missing'),
  // honeypot — must be absent or empty
  website:        z.string().max(0).optional().default(''),
})

// ── Turnstile verification ────────────────────────────────────────────────────
async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  // Skip in development — Turnstile requires a deployed domain
  if (process.env.NODE_ENV !== 'production') return true

  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return false

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    })
    const data = await res.json() as { success: boolean }
    return data.success === true
  } catch {
    return false
  }
}

// ── Route handler ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  // 1. Auth — only logged-in users
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const ip        = getClientIp(req)
  const userAgent = req.headers.get('user-agent') ?? 'unknown'

  // 2. Parse body
  let raw: unknown
  try { raw = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // 3. Validate with Zod
  const parsed = feedbackSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  }

  const { email, subject, message, turnstileToken, website } = parsed.data

  // 4. Honeypot — silent accept, log the attempt
  if (website.length > 0) {
    await logSecurityEvent('feedback_honeypot_triggered', {
      userId: session.user.id,
      ip,
      userAgent,
      metadata: { email },
    })
    // Return fake success — don't reveal detection
    return NextResponse.json({ success: true })
  }

  // 5. Rate limits: IP (5/hr), user (3/hr), email (3/hr)
  const [ipLimit, userLimit, emailLimit] = await Promise.all([
    checkRateLimit(`feedback:ip:${ip}`,                           5, 60 * 60 * 1000),
    checkRateLimit(`feedback:user:${session.user.id}`,            3, 60 * 60 * 1000),
    checkRateLimit(`feedback:email:${email.toLowerCase()}`,       3, 60 * 60 * 1000),
  ])

  if (!ipLimit.allowed || !userLimit.allowed || !emailLimit.allowed) {
    await logSecurityEvent('feedback_rate_limited', {
      userId: session.user.id,
      ip,
      userAgent,
      metadata: {
        email,
        ipBlocked:    !ipLimit.allowed,
        userBlocked:  !userLimit.allowed,
        emailBlocked: !emailLimit.allowed,
      },
    })
    return NextResponse.json(
      { error: 'Too many requests. Please wait before sending another message.' },
      { status: 429 }
    )
  }

  // 6. Turnstile CAPTCHA
  const captchaOk = await verifyTurnstile(turnstileToken, ip)
  if (!captchaOk) {
    await logSecurityEvent('feedback_captcha_failed', {
      userId: session.user.id,
      ip,
      userAgent,
      metadata: { email },
    })
    return NextResponse.json(
      { error: 'CAPTCHA verification failed. Please try again.' },
      { status: 400 }
    )
  }

  // 7. Persist to database
  try {
    await db.feedbackMessage.create({
      data: {
        userId:    session.user.id,
        email,
        subject,
        message,
        ip,
        userAgent,
      },
    })
  } catch (err) {
    console.error('[Feedback] DB write error:', err)
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }

  // 8. Email notification — fire-and-forget, never fail the user
  try {
    await sendFeedbackNotification({
      senderName:  session.user.name ?? 'User',
      senderEmail: email,
      subject,
      message,
      userId:      session.user.id,
    })
  } catch (err) {
    // Message is already saved — log the email failure but don't surface it
    console.error('[Feedback] Email send error:', err)
  }

  return NextResponse.json({ success: true })
}
