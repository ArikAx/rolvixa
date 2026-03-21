import type { Metadata } from 'next'
import { SessionProvider } from 'next-auth/react'
import { auth } from '@/auth'
import LogoutButton from '@/components/LogoutButton'
import Link from 'next/link'
import './globals.css'

export const metadata: Metadata = {
  title: 'Job Application Tracker',
  description: 'Track your job applications, CV versions, and interview progress.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50">
        <SessionProvider>
          {session?.user && (
            <header className="border-b border-slate-200 bg-white shadow-sm">
              <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
                <Link href="/" className="text-sm font-semibold text-slate-900 hover:text-indigo-700 transition">
                  Job Application Tracker
                </Link>
                <div className="flex items-center gap-3">
                  <span className="hidden text-sm text-slate-500 sm:block">{session.user.email}</span>
                  <Link href="/account/security" className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 transition">
                    Security
                  </Link>
                  <LogoutButton />
                </div>
              </div>
            </header>
          )}
          {children}
        </SessionProvider>
      </body>
    </html>
  )
}
