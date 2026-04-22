import { hash, verify } from '@node-rs/argon2'
import crypto from 'crypto'
import { prisma } from './prisma'

const db = prisma as any

/**
 * @description Hashes a plaintext password with Argon2id using NIST-recommended parameters (64 MiB memory, 3 iterations, parallelism 4).
 * @param {string} password - Plaintext password to hash.
 * @returns {Promise<string>} The encoded Argon2id hash string suitable for storage.
 */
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

/**
 * @description Verifies a plaintext password against a stored Argon2id hash in constant time.
 * @param {string} storedHash - Encoded Argon2id hash previously produced by `hashPassword`.
 * @param {string} password - Plaintext password supplied by the user.
 * @returns {Promise<boolean>} `true` when the password matches the hash.
 */
export async function verifyPassword(storedHash: string, password: string): Promise<boolean> {
  return verify(storedHash, password)
}

/**
 * @description Generates a cryptographically secure random token (32 bytes encoded as 64 hex characters).
 * @returns {string} 64-character lowercase hex token.
 */
// Generate a cryptographically secure random token (32 bytes = 64 hex chars)
export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * @description Hashes a token with SHA-256 for safe at-rest storage (one-way; the original token is not recoverable).
 * @param {string} token - Plaintext token returned to the user (e.g. email verification, password reset).
 * @returns {string} Hex-encoded SHA-256 digest.
 */
// Hash a token for safe storage (SHA-256, non-reversible)
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// Encrypt/decrypt TOTP secrets
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY
  ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex')
  : null

/**
 * @description Encrypts a secret with AES-256-GCM using the configured `ENCRYPTION_KEY`; falls back to passthrough when the key is unset (dev only).
 * @param {string} text - UTF-8 plaintext to encrypt (e.g. a TOTP secret).
 * @returns {string} Base64-encoded `iv|tag|ciphertext`, or the original text when no key is configured.
 */
export function encryptSecret(text: string): string {
  if (!ENCRYPTION_KEY) return text // fallback for dev without key
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv)
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, encrypted]).toString('base64')
}

/**
 * @description Reverses `encryptSecret`, decrypting an AES-256-GCM payload; returns the input unchanged when the key is unset or decryption fails.
 * @param {string} encoded - Base64-encoded payload previously produced by `encryptSecret`.
 * @returns {string} Decrypted UTF-8 plaintext, or the input string when no key is configured / decryption fails.
 */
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

/**
 * @description Database-backed sliding-window rate limiter that works across serverless instances; fails open on DB errors so requests are not blocked.
 * @param {string} key - Unique identifier for the bucket (e.g. `"login:ip:1.2.3.4"`).
 * @param {number} limit - Maximum number of allowed actions in the window.
 * @param {number} windowMs - Window length in milliseconds before the counter resets.
 * @returns {Promise<{ allowed: boolean, remaining: number }>} Whether the request is allowed and how many actions remain in the window.
 */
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

/**
 * @description Persists an audit-log entry for a security-relevant event (fire-and-forget; swallows all errors so audit failures never break the caller).
 * @param {string} type - Event type label (e.g. `"login_success"`, `"rate_limit_exceeded"`).
 * @param {{ userId?: string, ip?: string, userAgent?: string, metadata?: Record<string, unknown> }} [options={}] - Optional context: userId, ip, userAgent, and arbitrary JSON metadata.
 * @returns {Promise<void>} Always resolves, even if the underlying write fails.
 */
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

/**
 * @description Checks whether a password has appeared in a known breach using the Have-I-Been-Pwned k-anonymity API (only the first 5 SHA-1 hex chars are sent).
 * @param {string} password - Plaintext password to check.
 * @returns {Promise<boolean>} `true` when the password is found in HIBP; `false` on miss or any network/API failure (fail open).
 */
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

/**
 * @description Scores password strength using a passphrase-friendly length heuristic and returns a 0–4 score plus a user-facing message.
 * @param {string} password - Candidate password.
 * @returns {{ valid: boolean, score: number, message: string }} Validity flag, 0–4 strength score, and a human-readable message.
 */
// Validate password strength (length-based, passphrase-friendly)
export function validatePasswordStrength(password: string): {
  valid: boolean
  score: number  // 0-4
  message: string
} {
  const len = password.length
  if (len < 8) return { valid: false, score: 0, message: 'Too short — use at least 8 characters' }
  if (len < 10) return { valid: true, score: 1, message: 'Weak — longer is better' }
  if (len < 12) return { valid: true, score: 2, message: 'Fair' }
  if (len < 14) return { valid: true, score: 3, message: 'Strong' }
  return { valid: true, score: 4, message: 'Very strong' }
}

/**
 * @description Generates 10 MFA recovery codes in `XXXX-XXXX-XXXX` format using cryptographically secure random bytes.
 * @returns {string[]} An array of 10 uppercase hex recovery codes.
 */
// Generate MFA recovery codes (10 codes, XXXX-XXXX-XXXX format)
export function generateRecoveryCodes(): string[] {
  return Array.from({ length: 10 }, () => {
    const bytes = crypto.randomBytes(6).toString('hex').toUpperCase()
    return `${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-${bytes.slice(8, 12)}`
  })
}

/**
 * @description Normalizes (strips dashes, uppercases) and SHA-256-hashes a recovery code for safe at-rest comparison.
 * @param {string} code - Recovery code as entered by the user (with or without dashes / case).
 * @returns {string} Hex-encoded SHA-256 digest of the normalized code.
 */
// Hash a recovery code for storage
export function hashRecoveryCode(code: string): string {
  return crypto.createHash('sha256').update(code.replace(/-/g, '').toUpperCase()).digest('hex')
}

/**
 * @description Resolves the originating client IP from request headers, accounting for `x-forwarded-for` (taking the first hop) and `x-real-ip` set by Vercel/Cloudflare.
 * @param {Request} request - Incoming Fetch API request.
 * @returns {string} Best-guess IP, or the literal string `"unknown"` when no header is present.
 */
// Get client IP from request headers (works behind Vercel/Cloudflare proxy)
export function getClientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown'
  )
}
