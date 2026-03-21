import type { JobSourceType } from '@/types'

export function detectJobSource(url: string): JobSourceType {
  try {
    const { hostname, pathname } = new URL(url)
    const host = hostname.toLowerCase()
    const path = pathname.toLowerCase()

    if (
      host === 'boards.greenhouse.io' ||
      host.endsWith('.greenhouse.io') ||
      path.includes('/gh/')
    ) return 'greenhouse'

    if (host === 'jobs.lever.co' || host.endsWith('.lever.co')) return 'lever'

    if (
      host === 'jobs.ashbyhq.com' ||
      host.endsWith('.ashbyhq.com') ||
      host.endsWith('.jobs.ashby.io')
    ) return 'ashby'

    if (host.endsWith('.myworkdayjobs.com') || host.includes('wd1.myworkdayjobs') || host.includes('wd3.myworkdayjobs')) return 'workday'

    if (host.includes('linkedin.com')) return 'linkedin_manual'
    if (host.includes('glassdoor.com')) return 'glassdoor_manual'

    return 'company_site'
  } catch {
    return 'unknown'
  }
}

export function isRestrictedSource(source: JobSourceType): boolean {
  return source === 'linkedin_manual' || source === 'glassdoor_manual'
}

export function validateJobUrl(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return 'Only HTTP and HTTPS URLs are supported'
    }
    // Block obviously private/local hostnames
    const host = parsed.hostname.toLowerCase()
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\.\d+\.\d+\.\d+$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host) ||
      /^192\.168\.\d+\.\d+$/.test(host)
    ) {
      return 'Private or local URLs are not allowed'
    }
    return null
  } catch {
    return 'Invalid URL'
  }
}
