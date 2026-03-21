import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from '@/lib/prisma'
import { authConfig } from './auth.config'
import { verifyPassword, checkRateLimit, logSecurityEvent } from './lib/security'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = prisma as any

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        _ip: {},
        _userAgent: {},
      },
      async authorize(credentials) {
        const email = (credentials?.email as string | undefined)?.toLowerCase().trim()
        const password = credentials?.password as string | undefined
        const ip = credentials?._ip as string | undefined
        const userAgent = credentials?._userAgent as string | undefined

        if (!email || !password) return null

        // Rate limit: 10 attempts per IP per 15 minutes
        if (ip) {
          const ipLimit = await checkRateLimit(`login:ip:${ip}`, 10, 15 * 60 * 1000)
          if (!ipLimit.allowed) {
            await logSecurityEvent('rate_limit_exceeded', { ip, metadata: { action: 'login' } })
            return null
          }
        }

        // Rate limit: 5 attempts per email per 15 minutes
        const emailLimit = await checkRateLimit(`login:email:${email}`, 5, 15 * 60 * 1000)
        if (!emailLimit.allowed) {
          await logSecurityEvent('account_locked', { ip, userAgent, metadata: { email, action: 'login' } })
          return null
        }

        const user = await db.user.findUnique({
          where: { email },
          include: { mfaConfig: { select: { enabled: true } } },
        })

        // Constant-time: always run password verification even if user not found
        const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$dummysalt$dummyhash'
        const valid = user
          ? await verifyPassword(user.passwordHash, password).catch(() => false)
          : await verifyPassword(dummyHash, password).catch(() => false)

        if (!user || !valid) {
          await logSecurityEvent('login_failure', {
            ip,
            userAgent,
            metadata: { email },
          })
          return null
        }

        // Check account lockout
        if (user.lockedUntil && user.lockedUntil > new Date()) {
          await logSecurityEvent('login_failure', {
            userId: user.id,
            ip,
            userAgent,
            metadata: { reason: 'account_locked' },
          })
          return null
        }

        await logSecurityEvent('login_success', {
          userId: user.id,
          ip,
          userAgent,
        })

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified,
          mfaEnabled: user.mfaConfig?.enabled ?? false,
          mfaVerified: false,
        }
      },
    }),
  ],
})
