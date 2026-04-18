import type { Metadata } from 'next'
import { SessionProvider } from 'next-auth/react'
import { Analytics } from '@vercel/analytics/next'
import NotificationProvider from '@/components/NotificationProvider'
import './globals.css'
import { SpeedInsights } from '@vercel/speed-insights/next';

export const metadata: Metadata = {
  title: 'Rolvixa',
  description: 'Track your job applications, CV versions, and interview progress.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background">
        <SessionProvider>
          <NotificationProvider>
            {children}
            <SpeedInsights />
          </NotificationProvider>
        </SessionProvider>
        <Analytics />
      </body>
    </html>
  )
}
