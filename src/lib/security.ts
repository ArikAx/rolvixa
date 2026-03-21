import { hash, verify } from '@node-rs/argon2'
import crypto from 'crypto'
import { prisma } from './prisma'

const db = prisma as any

// Argon2id - NIST recommended parameters (Algorithm.Argon2id = 2)
export async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    algorithm: 2, // Argon2id
    memoryCost: 65536,   // 64 MiB
    timeCost: 3,
    parallelism: 4,
    outputLen: 32,
  })
}

export async function verifyPassword(storedHash: string, password: string): Promise<boolean> {
  return verify(storedHash, password)
}

// Generate a cryptographically secure random token (32 bytes = 64 hex chars)
export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

// Hash a token for safe storage (SHA-256, non-reversible)
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// Encrypt/decrypt TOTP secrets
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY
  ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex')
  : null

export function encryptSecret(text: string): string {
  if (!ENCRYPTION_KEY) return text // fallback for dev without key
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, encrypted]).toString('base64')
}

export function decryptSecret(encoded: string): string {
  if (!ENCRYPTION_KEY) return encoded
  try {
    const data = Buffer.from(encoded, 'base64')
    const iv = data.subarray(0, 12)
    const tag = data.subarray(12, 28)
    const encrypted = data.subarray(28)
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv)
    decipher.setAuthTag(tag)
    return decipher.update(encrypted).toString('utf8') + decipher.final('utf8')
  } catch {
    return encoded
  }
}

// Database-backed rate limiter (works across serverless instances)
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number }> {
  const now = new Date()

  try {
    const existing = await db.rateLimit.findUnique({ where: { key } })

    if (!existing || existing.resetAt < now) {
      await db.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
        update: { count: 1, resetAt: new Date(now.getTime() + windowMs) },
      })
      return { allowed: true, remaining: limit - 1 }
    }

    if (existing.count >= limit) {
      return { allowed: false, remaining: 0 }
    }

    await db.rateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    })

    return { allowed: true, remaining: limit - existing.count - 1 }
  } catch {
    // Fail open on rate limit errors
    return { allowed: true, remaining: 1 }
  }
}

// Log a security event (fire-and-forget, never throws)
export async function logSecurityEvent(
  type: string,
  options: {
    userId?: string
    ip?: string
    userAgent?: string
    metadata?: Record<string, unknown>
  } = {}
): Promise<void> {
  try {
    await db.securityEvent.create({
      data: {
        type,
        userId: options.userId ?? null,
        ip: options.ip ?? null,
        userAgent: options.userAgent ?? null,
        metadata: options.metadata ?? null,
      },
    })
  } catch {
    // Never throw from audit logging
  }
}

// Check password against HIBP via k-anonymity (SHA-1 prefix)
export async function isPasswordBreached(password: string): Promise<boolean> {
  try {
    const sha1 = crypto.createHash('sha1').update(password).digest('hex').toUpperCase()
    const prefix = sha1.slice(0, 5)
    const suffix = sha1.slice(5)

    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'Add-Padding': 'true' },
    })

    if (!response.ok) return false

    const text = await response.text()
    return text.split('\r\n').some((line) => line.split(':')[0] === suffix)
  } catch {
    return false // Fail open — don't block registration if HIBP is unavailable
  }
}

// Validate password strength (length-based, passphrase-friendly)
export function validatePasswordStrength(password: string): {
  valid: boolean
  score: number  // 0-4
  message: string
} {
  const len = password.length
  if (len < 12) return { valid: false, score: 0, message: 'Too short — use at least 12 characters' }
  if (len < 16) return { valid: true, score: 1, message: 'Weak — longer is better' }
  if (len < 20) return { valid: true, score: 2, message: 'Fair' }
  if (len < 28) return { valid: true, score: 3, message: 'Strong' }
  return { valid: true, score: 4, message: 'Very strong' }
}

// Generate MFA recovery codes (10 codes, XXXX-XXXX-XXXX format)
export function generateRecoveryCodes(): string[] {
  return Array.from({ length: 10 }, () => {
    const bytes = crypto.randomBytes(6).toString('hex').toUpperCase()
    return `${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-${bytes.slice(8, 12)}`
  })
}

// Hash a recovery code for storage
export function hashRecoveryCode(code: string): string {
  return crypto.createHash('sha256').update(code.replace(/-/g, '').toUpperCase()).digest('hex')
}

// Get client IP from request headers (works behind Vercel/Cloudflare proxy)
export function getClientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown'
  )
}
