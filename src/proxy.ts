import NextAuth from 'next-auth'
import { authConfig } from './auth.config'
import { NextResponse } from 'next/server'

const { auth } = NextAuth(authConfig)

export default auth((req) => {
  const { pathname } = req.nextUrl
  const isLoggedIn = !!req.auth
  const session = req.auth

  // Landing page — public, but redirect authenticated users to dashboard
  if (pathname === '/') {
    if (isLoggedIn) return NextResponse.redirect(new URL('/dashboard', req.url))
    return NextResponse.next()
  }

  const isAuthPublic =
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/verify-email') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/account/security')||
    pathname.startsWith('/api/cron/send-reminders') // Allow cron endpoints without auth (they have their own secret-based auth)

  if (isAuthPublic) {
    // Redirect logged-in users away from auth pages (but not /verify-email)
    if (isLoggedIn && !pathname.startsWith('/verify-email') &&
        (pathname === '/login' || pathname === '/register' ||
         pathname === '/forgot-password' || pathname.startsWith('/reset-password'))) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }
    return NextResponse.next()
  }

  if (!isLoggedIn) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Email verification gate
  if (
    !session?.user?.emailVerified &&
    !pathname.startsWith('/verify-email') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/account/security')
  ) {
    return NextResponse.redirect(new URL('/verify-email', req.url))
  }

  // MFA gate: if MFA is enabled and not yet verified, redirect to /mfa
  if (
    session?.user?.mfaEnabled &&
    !session?.user?.mfaVerified &&
    !pathname.startsWith('/mfa') &&
    !pathname.startsWith('/api/')
  ) {
    return NextResponse.redirect(new URL('/mfa', req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
