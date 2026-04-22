import type { ExtractedJobData } from '@/types'

const REMOTE_HINTS = /\bremote\b/i
const HYBRID_HINTS = /\bhybrid\b/i
const ONSITE_HINTS = /\bon.?site\b|in.?office\b/i
const CONTRACT_HINTS = /\bcontract\b|\bfreelance\b/i
const PART_TIME_HINTS = /\bpart.?time\b/i

/**
 * @description Maps raw employment-type / location / title strings into one of the canonical work-type values (Contract, Part-time, Remote, Hybrid, On-site).
 * @param {string | null | undefined} employmentType - Raw employment-type field from the source page (e.g. "FULL_TIME", "Contract").
 * @param {string | null | undefined} location - Raw location string, scanned for remote/hybrid/on-site keywords.
 * @param {string | null | undefined} title - Raw job title, also scanned for the same keywords.
 * @returns {string | null} The canonical work-type label, or `null` when no hint matches.
 */
/** Map raw employment/location strings to our WORK_TYPES values */
export function normalizeWorkType(
  employmentType: string | null | undefined,
  location: string | null | undefined,
  title: string | null | undefined
): string | null {
  const combined = [employmentType, location, title].filter(Boolean).join(' ')
  if (CONTRACT_HINTS.test(combined)) return 'Contract'
  if (PART_TIME_HINTS.test(combined)) return 'Part-time'
  if (REMOTE_HINTS.test(combined)) return 'Remote'
  if (HYBRID_HINTS.test(combined)) return 'Hybrid'
  if (ONSITE_HINTS.test(combined)) return 'On-site'
  return null
}

/**
 * @description Removes HTML tags and decodes common entities, converting block-level breaks (`<br>`, `</p>`, `</li>`) into newlines and collapsing whitespace.
 * @param {string} html - HTML fragment or document to clean.
 * @returns {string} Plain-text version with normalized whitespace and decoded entities.
 */
/** Strip HTML tags and collapse whitespace */
export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * @description Extracts a company name from a path segment of an ATS URL (Greenhouse/Lever/Ashby pattern), title-casing dashes/underscores.
 * @param {string} url - Job URL whose pathname contains the company slug.
 * @param {number} [segmentIndex=0] - Zero-based index of the path segment containing the company slug.
 * @returns {string | null} Title-cased company name, or `null` when the URL is invalid or the segment is missing.
 */
/** Extract company name from a Greenhouse/Lever/Ashby URL path segment */
export function companyFromPathSegment(url: string, segmentIndex = 0): string | null {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean)
    const raw = parts[segmentIndex]
    if (!raw) return null
    return raw.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  } catch {
    return null
  }
}

/**
 * @description Scans free text for known technology keywords (frameworks, languages, tools) and returns up to 20 unique matches.
 * @param {string} text - Description or job-ad text to scan for skills.
 * @returns {string[]} Deduplicated, capped list of detected skill keywords.
 */
/** Extract skills from a description text using common patterns */
export function extractSkillsFromText(text: string): string[] {
  const skills = new Set<string>()
  // Common skill keywords
  const SKILL_RE =
    /\b(React|Vue|Angular|Next\.?js|Node\.?js|TypeScript|JavaScript|Python|Java|C\+\+|C#|Go|Rust|PHP|Ruby|Swift|Kotlin|SQL|PostgreSQL|MySQL|MongoDB|Redis|Docker|Kubernetes|AWS|Azure|GCP|GraphQL|REST|Git|CI\/CD|Agile|Scrum|HTML|CSS|TailwindCSS|Figma|Sass|Jest|Cypress|Prisma|Django|FastAPI|Spring|Rails|Flutter|React Native)\b/g
  let match: RegExpExecArray | null
  while ((match = SKILL_RE.exec(text)) !== null) {
    skills.add(match[1])
  }
  return [...skills].slice(0, 20)
}

/**
 * @description Maps a schema.org JobPosting JSON-LD object to our `ExtractedJobData` shape, flattening location parts and stripping HTML from the description.
 * @param {Record<string, unknown>} data - Raw JSON-LD object with `@type === "JobPosting"`.
 * @param {string} url - Source URL stored as `jobLink` in the result.
 * @returns {Partial<ExtractedJobData>} Mapped fields including title, company, location, work type, salary, posted date, and skills.
 */
/** Parse a JSON-LD JobPosting object into ExtractedJobData fields */
export function parseJsonLdJobPosting(
  data: Record<string, unknown>,
  url: string
): Partial<ExtractedJobData> {
  const hiringOrg = data.hiringOrganization as Record<string, unknown> | undefined
  const rawLocation = data.jobLocation as
    | Record<string, unknown>
    | Array<Record<string, unknown>>
    | undefined
  const locationObj = Array.isArray(rawLocation) ? rawLocation[0] : rawLocation
  const address = locationObj?.address as Record<string, unknown> | undefined

  const locationParts = [
    address?.addressLocality,
    address?.addressRegion,
    address?.addressCountry,
  ].filter(Boolean)
  const location = locationParts.length ? (locationParts.join(', ') as string) : null

  const rawDesc = (data.description as string | undefined) ?? ''
  const description = rawDesc ? stripHtml(rawDesc).slice(0, 5000) : null
  const employmentType = (data.employmentType as string | undefined) ?? null

  return {
    jobTitle: (data.title as string | undefined) ?? null,
    companyName: (hiringOrg?.name as string | undefined) ?? null,
    location,
    description,
    employmentType,
    workType: normalizeWorkType(employmentType, location, data.title as string | undefined),
    salary: data.baseSalary
      ? JSON.stringify(data.baseSalary)
      : (data.salaryCurrency as string | undefined) ?? null,
    postedDate: (data.datePosted as string | undefined) ?? null,
    jobLink: url,
    skills: description ? extractSkillsFromText(description) : [],
  }
}
