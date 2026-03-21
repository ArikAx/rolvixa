import type { NextAuthConfig } from 'next-auth'

export const authConfig: NextAuthConfig = {
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [],
  cookies: {
    sessionToken: {
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 7, // 7 days
      },
    },
  },
  callbacks: {
    jwt({ token, user, trigger, session: sessionUpdate }) {
      // Handle client-side session.update() calls (used for MFA verification)
      if (trigger === 'update' && sessionUpdate?.mfaVerified !== undefined) {
        token.mfaVerified = sessionUpdate.mfaVerified as boolean
      }
      if (user) {
        token.id = user.id as string
        token.emailVerified = (user as { emailVerified?: Date | null }).emailVerified ?? null
        token.mfaEnabled = (user as { mfaEnabled?: boolean }).mfaEnabled ?? false
        token.mfaVerified = (user as { mfaVerified?: boolean }).mfaVerified ?? false
      }
      return token
    },
    session({ session, token }) {
      if (token.id) {
        session.user.id = token.id
        session.user.emailVerified = (token.emailVerified as Date | null | undefined) ?? null
        session.user.mfaEnabled = token.mfaEnabled as boolean | undefined
        session.user.mfaVerified = token.mfaVerified as boolean | undefined
      }
      return session
    },
  },
}
