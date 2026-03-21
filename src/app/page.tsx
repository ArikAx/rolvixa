import Link from 'next/link'
import GetStartedForm from '@/components/GetStartedForm'

export default function ApplyTrackLandingPage() {
  const features = [
    {
      title: 'Track Applications',
      description:
        'Organize all your job applications, track the status, and manage CV versions for each application.',
      icon: <TrackIcon />,
    },
    {
      title: 'Smart Import',
      description:
        'Import job details directly from job sites, or extract CV information from your resume PDF.',
      icon: <WandIcon />,
    },
    {
      title: 'Analytics & Reminders',
      description:
        'Visualize your job application progress and never miss a follow-up with smart reminders.',
      icon: <BarsIcon />,
    },
  ]

  const jobs = [
    {
      company: 'Glassdoor',
      role: 'Design Intern',
      status: 'Applied',
      statusClass: 'bg-blue-100 text-blue-700',
      logo: 'G',
      logoClass: 'bg-cyan-500 text-white',
    },
    {
      company: 'Google',
      role: 'Software Engineer',
      status: 'Ongoing',
      statusClass: 'bg-violet-100 text-violet-700',
      logo: 'G',
      logoClass: 'bg-white text-gray-700 border border-gray-200',
    },
    {
      company: 'Amazon Web Services',
      role: 'Frontend Developer',
      status: 'Pending Review',
      statusClass: 'bg-amber-100 text-amber-700',
      logo: 'A',
      logoClass: 'bg-slate-900 text-white',
    },
    {
      company: 'Stripe',
      role: 'Backend Developer',
      status: 'Rejected',
      statusClass: 'bg-rose-100 text-rose-700',
      logo: 'S',
      logoClass: 'bg-violet-600 text-white',
    },
  ]

  return (
    <div className="min-h-screen bg-[#f5f4fb] text-slate-900">
      <div className="mx-auto max-w-7xl px-6 pb-20 pt-8 lg:px-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-10 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-sm">
              <div className="absolute inset-0 flex items-center justify-center text-white">
                <LogoIcon />
              </div>
            </div>
            <span className="text-2xl font-bold tracking-tight">ApplyTrack</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="rounded-2xl bg-gradient-to-r from-violet-600 to-blue-500 px-6 py-3 text-sm font-medium text-white shadow-md transition hover:opacity-95"
            >
              Sign Up
            </Link>
          </div>
        </header>

        <section className="relative overflow-hidden pt-16 lg:pt-20">
          <div className="absolute right-0 top-0 -z-10 h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle_at_center,rgba(124,58,237,0.18),rgba(124,58,237,0.03),transparent_68%)] blur-2xl" />
          <div className="absolute right-24 top-8 -z-10 h-6 w-6 rounded-full bg-violet-200" />
          <div className="absolute right-40 top-20 -z-10 h-3 w-3 rounded-full bg-blue-200" />

          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div className="max-w-xl pt-6">
              <h1 className="text-5xl font-bold leading-tight tracking-tight text-slate-900 sm:text-6xl">
                Track your job
                <br />
                applications effortlessly
              </h1>
              <p className="mt-8 max-w-lg text-xl leading-9 text-slate-600">
                Stay organized and land your dream job with ApplyTrack. Manage your CVs and job
                applications all in one place.
              </p>

              <GetStartedForm />

              <p className="mt-5 text-base text-slate-500">Free to use — No credit card required</p>
            </div>

            <div className="relative lg:justify-self-end">
              <div className="absolute -left-10 top-14 -z-10 h-60 w-60 rounded-full bg-[radial-gradient(circle_at_center,rgba(96,165,250,0.16),rgba(96,165,250,0.02),transparent_72%)] blur-2xl" />
              <DashboardPreview jobs={jobs} />
            </div>
          </div>
        </section>

        <section className="pt-24 sm:pt-28">
          <h2 className="text-center text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Stay on top of your job search
          </h2>

          <div className="mx-auto mt-14 max-w-4xl">
            <ApplicationShowcase jobs={jobs} />
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-[28px] border border-white/60 bg-white/65 p-7 shadow-[0_10px_40px_rgba(107,114,128,0.08)] backdrop-blur-sm"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-violet-600">
                  {feature.icon}
                </div>
                <h3 className="text-3xl font-semibold tracking-tight text-slate-900">{feature.title}</h3>
                <p className="mt-4 text-lg leading-8 text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function DashboardPreview({ jobs }: { jobs: Array<JobData> }) {
  return (
    <div className="relative mx-auto max-w-[620px] rounded-[34px] border border-white/60 bg-white/75 p-4 shadow-[0_20px_80px_rgba(84,92,122,0.16)] backdrop-blur-sm">
      <div className="grid gap-4 md:grid-cols-[160px_1fr]">
        <div className="rounded-[28px] bg-gradient-to-b from-[#f4f2ff] to-[#f9f8ff] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white">
              <LogoIcon className="h-4 w-4" />
            </div>
            ApplyTrack
          </div>

          <div className="mt-5 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-500 px-4 py-3 text-sm font-medium text-white shadow-sm">
            Dashboard
          </div>

          <div className="mt-5 space-y-4 text-sm text-slate-400">
            <div>Applications</div>
            <div>CVs</div>
            <div>Reminders</div>
            <div>Settings</div>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold tracking-tight text-slate-900">
              Job Application Tracker
            </h3>
            <div className="flex gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <StatCard title="Total Applications" value="5.23" />
            <StatCard title="Ongoing" value="209" featured />
            <StatCard title="Total Interviews" value="552" />
          </div>

          <div className="mt-5 rounded-[24px] border border-slate-100 bg-[#fbfbfe] p-4">
            <div className="mb-3 text-sm font-medium text-slate-400">Job Applications</div>
            <div className="space-y-3">
              {jobs.map((job) => (
                <JobRow key={job.company} job={job} compact />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ApplicationShowcase({ jobs }: { jobs: Array<JobData> }) {
  return (
    <div className="relative rounded-[34px] border border-white/60 bg-white/70 p-4 shadow-[0_20px_80px_rgba(84,92,122,0.12)] backdrop-blur-sm">
      <div className="absolute -left-12 bottom-4 -z-10 h-44 w-44 rounded-full bg-[radial-gradient(circle_at_center,rgba(124,58,237,0.18),rgba(124,58,237,0.03),transparent_70%)] blur-xl" />
      <div className="absolute -right-8 bottom-8 -z-10 h-44 w-44 rounded-full bg-[radial-gradient(circle_at_center,rgba(96,165,250,0.16),rgba(96,165,250,0.03),transparent_70%)] blur-xl" />

      <div className="grid gap-4 md:grid-cols-[170px_1fr]">
        <div className="rounded-[28px] bg-gradient-to-b from-[#f4f2ff] to-[#faf8ff] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white">
              <LogoIcon className="h-4 w-4" />
            </div>
            ApplyTrack
          </div>

          <div className="mt-6 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-500 px-4 py-3 text-sm font-medium text-white shadow-sm">
            Dashboard
          </div>

          <div className="mt-5 space-y-4 text-sm text-slate-400">
            <div>Applications</div>
            <div>CVs</div>
            <div>Reminders</div>
            <div>Settings</div>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-5 shadow-sm">
          <h3 className="text-xl font-semibold tracking-tight text-slate-900">
            Job Application Tracker
          </h3>
          <div className="mt-5 space-y-3">
            {jobs.map((job) => (
              <JobRow key={job.company} job={job} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

type JobData = {
  company: string
  role: string
  status: string
  statusClass: string
  logo: string
  logoClass: string
}

function JobRow({ job, compact = false }: { job: JobData; compact?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-[22px] border border-slate-100 bg-white px-4 py-3 shadow-sm">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold ${job.logoClass}`}
      >
        {job.logo}
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-slate-900">{job.company}</div>
        <div className="truncate text-xs text-slate-500">{job.role}</div>
      </div>

      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${job.statusClass}`}>
        {job.status}
      </span>

      {!compact && (
        <button className="ml-1 shrink-0 rounded-full p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700">
          <ArrowRightIcon />
        </button>
      )}
    </div>
  )
}

function StatCard({
  title,
  value,
  featured = false,
}: {
  title: string
  value: string
  featured?: boolean
}) {
  return (
    <div
      className={[
        'rounded-[22px] border p-4 shadow-sm',
        featured
          ? 'border-violet-200 bg-gradient-to-r from-violet-600 to-blue-500 text-white'
          : 'border-slate-100 bg-white text-slate-900',
      ].join(' ')}
    >
      <div
        className={`text-2xl font-semibold tracking-tight ${featured ? 'text-white' : 'text-slate-900'}`}
      >
        {value}
      </div>
      <div className={`mt-1 text-xs ${featured ? 'text-violet-100' : 'text-slate-400'}`}>
        {title}
      </div>
    </div>
  )
}

function LogoIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M3.5 11.6 8.8 16.8c.3.3.8.3 1.1 0L20.5 6.3"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.7 9.7 7.2 5.2c.3-.3.8-.3 1.1 0l4.1 4.1"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".75"
      />
    </svg>
  )
}

function TrackIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 16v4m-2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function WandIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path d="m4 20 10-10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="m11 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Zm6 6 1.2 2.3L20.5 13l-2.3.7L17 16l-.7-2.3L14 13l2.3-.7L17 10Zm-7 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function BarsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <rect x="4" y="12" width="4" height="8" rx="1.5" fill="currentColor" opacity=".55" />
      <rect x="10" y="8" width="4" height="12" rx="1.5" fill="currentColor" opacity=".75" />
      <rect x="16" y="4" width="4" height="16" rx="1.5" fill="currentColor" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
