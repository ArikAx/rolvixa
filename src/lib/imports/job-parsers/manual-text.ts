import type { ExtractedJobData } from '@/types'
import { extractSkillsFromText, normalizeWorkType } from '../normalizers'

/**
 * @description Parses a copy-pasted plain-text job ad using line-by-line heuristics for title, company, location, salary, and skills.
 * @param {string} text - Plain-text job posting pasted by the user.
 * @param {string | null | undefined} url - Optional source URL stored in the result as `jobLink`.
 * @returns {Partial<ExtractedJobData>} Best-effort extracted fields plus warnings when no structured fields could be detected.
 */
export function parseJobText(
  text: string,
  url: string | null | undefined
): Partial<ExtractedJobData> {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const jobTitle = extractJobTitle(lines)
  const companyName = extractCompanyName(lines)
  const location = extractLocation(lines)
  const salary = extractSalary(text)
  const skills = extractSkillsFromText(text)
  const description = text.slice(0, 5000)

  return {
    jobTitle,
    companyName,
    location,
    salary,
    description,
    skills,
    workType: normalizeWorkType(null, location, text),
    jobLink: url ?? '',
    extractionWarnings:
      !jobTitle && !companyName
        ? ['Could not detect structured fields — please review all fields manually.']
        : [],
  }
}

function extractJobTitle(lines: string[]): string | null {
  // The first short line that doesn't look like a header/company is often the title
  for (const line of lines.slice(0, 8)) {
    if (line.length > 3 && line.length < 80 && !/^\d+$/.test(line)) {
      // Skip lines that look like company names (all caps short)
      if (!/^[A-Z\s]{2,30}$/.test(line)) return line
    }
  }
  // Try to find a line with "Engineer", "Developer", "Manager" etc.
  const TITLE_RE = /\b(engineer|developer|designer|manager|analyst|architect|lead|senior|junior|intern|director|head of|vp |vice president)\b/i
  for (const line of lines.slice(0, 15)) {
    if (TITLE_RE.test(line) && line.length < 100) return line
  }
  return lines[0] ?? null
}

function extractCompanyName(lines: string[]): string | null {
  const COMPANY_LABELS = /^(company|employer|about us|about the company|at\s+|join\s+)/i
  for (const line of lines.slice(0, 20)) {
    const stripped = line.replace(COMPANY_LABELS, '').trim()
    if (stripped && stripped.length < 60 && stripped !== line) return stripped
  }
  // Look for "at CompanyName" in early lines
  for (const line of lines.slice(0, 10)) {
    const m = line.match(/\bat\s+([A-Z][A-Za-z\s&,.]+)/u)
    if (m) return m[1].trim()
  }
  return null
}

function extractLocation(lines: string[]): string | null {
  const LOCATION_RE = /\b(remote|hybrid|on-?site|[\w\s]+,\s*(UK|US|USA|Germany|France|Poland|Israel|Canada|Australia|Netherlands|Spain|[\w]{2,3}))\b/i
  for (const line of lines.slice(0, 20)) {
    const m = line.match(LOCATION_RE)
    if (m) return m[0].trim()
  }
  return null
}

function extractSalary(text: string): string | null {
  const SALARY_RE = /(\$|€|£|USD|EUR|GBP)[\d,]+(?:\s*[-–]\s*[\d,]+)?(?:\s*[Kk])?(?:\s*(?:per\s+year|\/yr|annually|\/mo))?/i
  const m = text.match(SALARY_RE)
  return m ? m[0].trim() : null
}
