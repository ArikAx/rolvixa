import Link from 'next/link'
import { LayoutDashboard, Zap, BarChart3, Check, ArrowRight } from 'lucide-react'

const previewApps = [
  { position: 'Senior FE Engineer', company: 'Stripe', status: 'Interview', statusColor: 'bg-status-interview-bg text-status-interview' },
  { position: 'Product Designer',   company: 'Notion', status: 'Applied',   statusColor: 'bg-status-applied-bg text-status-applied' },
  { position: 'React Developer',    company: 'Vercel', status: 'Offer',     statusColor: 'bg-status-offer-bg text-status-offer' },
]

const features = [
  {
    icon: LayoutDashboard,
    title: 'Track Applications',
    desc: 'Keep every application in one place with status, notes, and next steps.',
  },
  {
    icon: Zap,
    title: 'Smart Import',
    desc: 'Paste a job link and instantly extract role, company, and requirements.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    desc: 'Visualize your job search with weekly activity charts and success metrics.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-card/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 h-[72px] flex items-center">
          <span className="text-xl font-bold">
            Apply<span className="text-gradient">Track</span>
          </span>
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-2xl px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="gradient-primary rounded-2xl px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="gradient-hero flex-1">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 py-14 lg:py-20">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">

            {/* Left copy */}
            <div className="flex-1 max-w-[540px] text-center lg:text-left">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-4">
                Job Search Tracker
              </p>
              <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight text-foreground">
                Track your job<br />
                <span className="text-gradient">applications</span><br />
                effortlessly
              </h1>
              <p className="text-base text-muted-foreground mt-5 mb-7 max-w-[400px] mx-auto lg:mx-0">
                Stay organized, follow up on time, and land your dream job — all in one clean dashboard.
              </p>

              {/* CTA row */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="h-12 rounded-2xl sm:w-[300px] w-full bg-card border border-border px-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
                <Link
                  href="/register"
                  className="gradient-primary h-12 rounded-2xl font-semibold flex items-center gap-2 px-6 w-full sm:w-auto justify-center text-primary-foreground hover:opacity-90 transition"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <p className="text-xs text-muted-foreground mt-3">Free to use — No credit card required</p>
            </div>

            {/* Right preview card */}
            <div className="flex-shrink-0 w-full max-w-[460px] lg:max-w-[480px]">
              <div className="bg-card rounded-[28px] border border-border shadow-card-lg overflow-hidden">
                {/* Card header */}
                <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Recent Applications</span>
                  <span className="text-xs text-muted-foreground">March 2026</span>
                </div>

                {/* Stat tiles */}
                <div className="grid grid-cols-3 gap-3 px-5 py-4 border-b border-border">
                  {[
                    { n: '47', l: 'Total' },
                    { n: '12', l: 'Active' },
                    { n: '5',  l: 'Interviews' },
                  ].map(s => (
                    <div key={s.l} className="bg-muted/50 rounded-2xl p-3 text-center">
                      <p className="text-xl font-bold text-foreground">{s.n}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{s.l}</p>
                    </div>
                  ))}
                </div>

                {/* App rows */}
                <div className="divide-y divide-border">
                  {previewApps.map((app, i) => (
                    <div key={i} className="flex items-center justify-between px-5 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{app.position}</p>
                        <p className="text-xs text-muted-foreground">{app.company}</p>
                      </div>
                      <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${app.statusColor}`}>
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Reminder chip */}
                <div className="px-5 py-3.5 border-t border-border bg-accent/40">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-muted-foreground">Upcoming:</span>
                    <span className="font-medium text-foreground">Stripe interview today at 2:00 PM</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-background py-12 lg:py-16">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {features.map(f => (
              <div
                key={f.title}
                className="bg-card rounded-2xl border border-border shadow-card p-6 flex flex-col gap-4"
              >
                <div className="w-11 h-11 rounded-2xl bg-accent flex items-center justify-center">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">{f.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1.5">{f.desc}</p>
                </div>
                <div className="mt-auto flex items-center gap-1.5 text-xs font-medium text-primary">
                  <Check className="w-3.5 h-3.5" /> Included free
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-[1200px] mx-auto px-8 flex items-center justify-between text-xs text-muted-foreground">
          <span>Apply<strong>Track</strong> · © 2026</span>
          <Link href="/login" className="hover:text-foreground transition">Sign In</Link>
        </div>
      </footer>
    </div>
  )
}
