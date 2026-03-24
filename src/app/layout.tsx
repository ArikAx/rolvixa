import type { Metadata } from 'next'
import { SessionProvider } from 'next-auth/react'
import './globals.css'

export const metadata: Metadata = {
  title: 'ApplyTrack',
  description: 'Track your job applications, CV versions, and interview progress.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background">
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  )
}
