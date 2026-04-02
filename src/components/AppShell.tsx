'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  LayoutDashboard,
  FileText,
  FileUser,
  Bell,
  BarChart3,
  Shield,
  HelpCircle,
  LogOut,
  MoreHorizontal,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: FileText, label: 'Applications', path: '/applications' },
  { icon: FileUser, label: 'CVs', path: '/cvs' },
  { icon: Bell, label: 'Reminders', path: '/reminders' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
]

const BOTTOM_NAV = [
  { icon: LayoutDashboard, label: 'Home', path: '/dashboard' },
  { icon: FileText, label: 'Applications', path: '/applications' },
  { icon: FileUser, label: 'CVs', path: '/cvs' },
  { icon: MoreHorizontal, label: 'More', path: '#more' },
]

const MORE_ITEMS = [
  { icon: Bell, label: 'Reminders', path: '/reminders' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: Bell, label: 'Notification History', path: '/notifications/history' },
  { icon: Shield, label: 'Security & Settings', path: '/account/security' },
  { icon: HelpCircle, label: 'Help & Feedback', path: '/help' },
]

interface AppShellProps {
  userName: string
  children: React.ReactNode
}

export default function AppShell({ userName, children }: AppShellProps) {
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)

  const isActive = (path: string) => pathname === path || (path !== '/dashboard' && pathname.startsWith(path))

  return (
    <div className="flex min-h-screen w-full bg-background">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col h-screen w-[248px] sticky top-0 z-30 border-r border-sidebar-border bg-sidebar">
        {/* Logo */}
        <div className="flex h-[72px] items-center border-b border-sidebar-border px-5 flex-shrink-0">
          <span className="text-lg font-bold text-white tracking-tight">
            Rol<span className="text-gradient">vixa</span>
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
          {NAV_ITEMS.map(({ icon: Icon, label, path }) => (
            <Link
              key={path}
              href={path}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive(path)
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-white'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        {/* Bottom — always visible, no popup */}
        <div className="px-2 pb-4 border-t border-sidebar-border pt-4 space-y-1">
          {/* User row */}
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sidebar-foreground">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full gradient-primary text-sm font-bold text-white">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sidebar-foreground">{userName}</p>
            </div>
          </div>

          {/* Security */}
          <Link
            href="/account/security"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-white transition"
          >
            <Shield className="h-[18px] w-[18px] shrink-0" />
            <span>Security & Settings</span>
          </Link>

          {/* Help */}
          <Link
            href="/help"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-white transition"
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" />
            <span>Help &amp; Feedback</span>
          </Link>

          {/* Sign out */}
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-sidebar-accent transition"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Mobile top bar */}
        <header className="lg:hidden flex items-center h-16 px-4 bg-card border-b border-border gap-3 sticky top-0 z-20">
          <span className="font-bold text-base text-foreground">
            Rol<span className="text-gradient">vixa</span>
          </span>
        </header>

        {/* Page content — extra pb for mobile bottom nav */}
        <main className="flex-1 overflow-auto pb-24 lg:pb-0">
          {children}
        </main>
      </div>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-card border-t border-border h-[64px] flex items-center justify-around px-2">
        {BOTTOM_NAV.map(({ icon: Icon, label, path }) => (
          path === '#more' ? (
            <button
              key={label}
              onClick={() => setMoreOpen(true)}
              className="flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-all text-muted-foreground"
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          ) : (
            <Link
              key={path}
              href={path}
              className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-all ${
                isActive(path) ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          )
        ))}
      </nav>

      {/* ── More Bottom Sheet ── */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMoreOpen(false)} />
          <div className="relative bg-card rounded-t-2xl p-6 pb-8">
            <div className="flex items-center justify-between mb-5">
              <span className="text-base font-semibold text-foreground">More</span>
              <button onClick={() => setMoreOpen(false)} className="p-1.5 rounded-lg hover:bg-muted">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {MORE_ITEMS.map(({ icon: Icon, label, path }) => (
                <Link
                  key={path}
                  href={path}
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-3 p-4 rounded-2xl bg-muted/60 hover:bg-accent transition-colors"
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium text-foreground">{label}</span>
                </Link>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-border">
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="flex w-full items-center gap-3 p-4 rounded-2xl bg-muted/60 hover:bg-destructive/10 transition-colors text-destructive"
              >
                <LogOut className="h-5 w-5" />
                <span className="text-sm font-medium">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
