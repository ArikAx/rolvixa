import type {
  ExtractedCVData,
  CVEducation,
  CVWorkExperience,
  CVProject,
} from '@/types'

// ── Heading normalizer ───────────────────────────────────────────────────────

/**
 * Collapse spaced headings like "S U M M A R Y" → "SUMMARY".
 * These are common in design-heavy CV templates.
 */
function normalizeHeading(line: string): string {
  // Match lines where every character is a letter or space, letters are single
  // and separated by single spaces: "S U M M A R Y"
  if (/^[A-Z](\s[A-Z])+(\s[A-Z&])*\s*$/.test(line.trim())) {
    return line.replace(/\s+/g, '').toUpperCase()
  }
  return line
}

// ── Section detection ────────────────────────────────────────────────────────

const SECTION_PATTERNS: Record<string, RegExp> = {
  summary:
    /^(SUMMARY|PROFILE|OBJECTIVE|ABOUT ME|PROFESSIONAL SUMMARY|CAREER OBJECTIVE|ABOUT)$/,
  skills:
    /^(SKILLS|TECHNICAL SKILLS|TECHNICALSKILLS|CORE COMPETENCIES|TECHNOLOGIES|TECH STACK|KEY SKILLS|TOOLS)$/,
  experience:
    /^(EXPERIENCE|WORK EXPERIENCE|EMPLOYMENT|PROFESSIONAL EXPERIENCE|CAREER HISTORY|WORK HISTORY|RESEARCH EXPERIENCE|RESEARCH|PROJECTS?)$/,
  education:
    /^(EDUCATION|ACADEMIC|QUALIFICATIONS|ACADEMIC BACKGROUND|STUDIES)$/,
  certifications:
    /^(CERTIFICATIONS?|CERTIFICATES?|LICENSES?|AWARDS?|ACHIEVEMENTS?|NOTABLE AWARDS?|HONORS?)$/,
  languages:
    /^(LANGUAGES?|SPOKEN LANGUAGES?|LANGUAGE SKILLS)$/,
  military:
    /^(MILITARY SERVICE|MILITARY|ARMY|NATIONAL SERVICE|ARMED FORCES)$/,
  volunteer:
    /^(VOLUNTEER|VOLUNTEERING|COMMUNITY SERVICE)$/,
}

interface Section {
  name: string
  lines: string[]
}

function splitIntoSections(text: string): Section[] {
  const rawLines = text.split('\n').map((l) => l.trim())
  const sections: Section[] = []
  let current: Section = { name: 'header', lines: [] }

  for (const raw of rawLines) {
    if (!raw) continue

    const normalized = normalizeHeading(raw).toUpperCase().trim()
    let matched = false

    for (const [sectionName, pattern] of Object.entries(SECTION_PATTERNS)) {
      if (pattern.test(normalized)) {
        if (current.lines.length > 0 || current.name !== 'header') {
          sections.push(current)
        }
        current = { name: sectionName, lines: [] }
        matched = true
        break
      }
    }

    if (!matched) {
      current.lines.push(raw)
    }
  }

  if (current.lines.length > 0) sections.push(current)
  return sections
}

// ── Contact extraction ───────────────────────────────────────────────────────

function extractEmail(text: string): string | null {
  const m = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/)
  return m ? m[0] : null
}

function extractPhone(text: string): string | null {
  const m = text.match(/(\+?\d[\d\s\-().]{7,}\d)/)
  return m ? m[1].trim() : null
}

function extractLinkedIn(text: string): string | null {
  // Full URL
  const urlMatch = text.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([^\s,<>"]+)/i
  )
  if (urlMatch) {
    return urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`
  }
  // "LinkedIn: Name" or "LinkedIn: username" label style (no URL)
  const labelMatch = text.match(/linkedin[:\s]+([A-Za-z0-9_.\- ]+?)(?:\n|$)/i)
  if (labelMatch) return labelMatch[1].trim()
  return null
}

function extractGitHub(text: string): string | null {
  // Full URL
  const urlMatch = text.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/([^\s,<>"\/]+)/i
  )
  if (urlMatch) {
    const user = urlMatch[1]
    return `https://github.com/${user}`
  }
  // "GitHub: username" label style
  const labelMatch = text.match(/github[:\s]+([A-Za-z0-9_.\-]+)/i)
  if (labelMatch) return `https://github.com/${labelMatch[1].trim()}`
  return null
}

function extractPortfolio(text: string): string | null {
  const m = text.match(
    /https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[^\s,<>"]+/i
  )
  return m ? m[0] : null
}

function extractName(headerLines: string[]): string | null {
  for (const line of headerLines.slice(0, 8)) {
    if (
      line.length > 2 &&
      line.length < 60 &&
      !line.includes('@') &&
      !/^\+?\d[\d\s\-()]{5,}$/.test(line) &&
      !/^https?/.test(line) &&
      !/^(email|phone|github|linkedin|portfolio|tel|mobile)[:\s]/i.test(line)
    ) {
      return line
    }
  }
  return null
}

function extractLocation(headerLines: string[], text: string): string | null {
  for (const line of headerLines.slice(0, 10)) {
    if (/^([A-Za-z\s]+,\s*[A-Za-z\s]{2,})$/.test(line) && line.length < 50) {
      return line
    }
  }
  const m = text.match(
    /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?,\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/
  )
  return m ? m[1] : null
}

// ── Skills extraction ────────────────────────────────────────────────────────

/**
 * Parse skills lines that may have category labels:
 *   "Frontend: React, Next.js, HTML, CSS"
 *   "• React  • TypeScript  • Node.js"
 */
function parseSkills(lines: string[]): string[] {
  const skills = new Set<string>()
  for (const line of lines) {
    // Strip leading "Category: " label (e.g. "Frontend:", "Backend:", "DevOps & Tools:")
    const withoutLabel = line.replace(/^[A-Za-z,./& ]+:\s*/, '').trim()
    const parts = withoutLabel
      .split(/[,|•·\t]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1 && s.length < 50)
    for (const p of parts) skills.add(p)
  }
  return [...skills].slice(0, 50)
}

// ── Experience parsing ───────────────────────────────────────────────────────

// Matches "Jan 2022", "2022", "Jan 2022 – Dec 2023", "(2024)", etc.
const DATE_RE =
  /\(?\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\.?\s*\d{4}\s*(?:[-–]\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)?\.?\s*(?:\d{4}|Present|Current|Now))?\b\)?/gi

// Matches a standalone year like "(2024)" or "2024"
const YEAR_RE = /\(?(\d{4})\)?/

function parseDateRange(text: string): { start: string | null; end: string | null } {
  const matches = [...text.matchAll(DATE_RE)]
  if (!matches.length) return { start: null, end: null }
  const full = matches[0][0].replace(/[()]/g, '').trim()
  const parts = full.split(/\s*[-–]\s*/)
  return { start: parts[0]?.trim() || null, end: parts[1]?.trim() || null }
}

/**
 * Detect if a line is likely an experience entry header.
 * Handles both standard "Company | Title | Date" and project-style "Title (2024)".
 */
function isExperienceHeader(line: string): boolean {
  DATE_RE.lastIndex = 0
  if (DATE_RE.test(line) && line.length < 200) return true
  DATE_RE.lastIndex = 0
  // Project style with year in parentheses
  if (YEAR_RE.test(line) && line.length < 150) return true
  return false
}

function parseExperience(lines: string[]): CVWorkExperience[] {
  const experiences: CVWorkExperience[] = []
  let current: Partial<CVWorkExperience> | null = null

  for (const line of lines) {
    if (isExperienceHeader(line)) {
      if (current?.title || current?.company) {
        experiences.push(toWorkExp(current))
      }
      DATE_RE.lastIndex = 0
      const { start, end } = parseDateRange(line)
      // Remove dates from line to extract title/company
      const cleaned = line.replace(DATE_RE, '').replace(/[()]/g, '').trim()
      // Split on common separators: "–", "—", "|", "·", 2+ spaces
      const parts = cleaned.split(/\s*[–—|·]\s*|\s{2,}/).map((s) => s.trim()).filter(Boolean)
      current = {
        title: parts[0] ?? '',
        company: parts[1] ?? '',
        startDate: start,
        endDate: end,
        description: '',
      }
    } else if (current) {
      // Skip lines that are just bullets/dashes with no content
      const clean = line.replace(/^[-•·]\s*/, '').trim()
      if (clean) {
        current.description = ((current.description ?? '') + ' ' + clean).trim()
      }
    }
  }

  if (current?.title || current?.company) experiences.push(toWorkExp(current))
  return experiences.slice(0, 10)
}

function toWorkExp(e: Partial<CVWorkExperience>): CVWorkExperience {
  return {
    company: e.company ?? '',
    title: e.title ?? '',
    startDate: e.startDate ?? null,
    endDate: e.endDate ?? null,
    description: e.description ? e.description.slice(0, 800) : null,
  }
}

// ── Education parsing ────────────────────────────────────────────────────────

const DEGREE_RE =
  /\b(B\.?S\.?c?\.?|B\.?A\.?|M\.?S\.?c?\.?|M\.?A\.?|Ph\.?D\.?|MBA|Bachelor|Master|Doctor|Associate|BSc|MSc|BEng|MEng|Diploma|Certificate)\b/i

function parseEducation(lines: string[]): CVEducation[] {
  const educations: CVEducation[] = []
  let current: Partial<CVEducation> | null = null

  for (const line of lines) {
    const hasDegree = DEGREE_RE.test(line)
    DATE_RE.lastIndex = 0
    const hasDates = DATE_RE.test(line)
    DATE_RE.lastIndex = 0

    if (hasDegree || hasDates) {
      if (current?.institution) educations.push(current as CVEducation)
      const { start, end } = parseDateRange(line)
      const degreeMatch = line.match(DEGREE_RE)
      // Remove dates and institution separators to get institution
      const cleaned = line.replace(DATE_RE, '').replace(/•|@|at\s/gi, ' ').trim()
      // The institution is usually after the degree description
      const instMatch = cleaned.match(/([A-Z][A-Za-z\s]+(?:University|Institute|College|School|Academy|Technology|Sciences?)[A-Za-z\s]*)/i)
      current = {
        institution: instMatch ? instMatch[1].trim() : cleaned.split(/,|•/).pop()?.trim() ?? '',
        degree: degreeMatch ? degreeMatch[0] : null,
        field: null,
        startDate: start,
        endDate: end,
      }
    } else if (current) {
      if (!current.institution && line.length < 80) current.institution = line
      else if (!current.field && line.length < 80 && !DATE_RE.test(line)) current.field = line
    }
  }

  if (current?.institution) educations.push(current as CVEducation)
  return educations.slice(0, 6)
}

// ── Projects ─────────────────────────────────────────────────────────────────

const URL_RE = /https?:\/\/[^\s,<>"]+/i

function parseProjects(lines: string[]): CVProject[] {
  const projects: CVProject[] = []
  let current: Partial<CVProject> | null = null

  for (const line of lines) {
    const urlMatch = line.match(URL_RE)
    if (line.length < 100 && !urlMatch) {
      if (current?.name) projects.push(current as CVProject)
      current = { name: line, description: null, url: null }
    } else if (current) {
      if (urlMatch) current.url = urlMatch[0]
      else current.description = ((current.description ?? '') + ' ' + line).trim()
    }
  }

  if (current?.name) projects.push(current as CVProject)
  return projects.slice(0, 10)
}

// ── Languages ─────────────────────────────────────────────────────────────────

function parseLanguages(lines: string[]): string[] {
  const langs = new Set<string>()
  for (const line of lines) {
    const parts = line.split(/[,|•·\t]+/).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 40)
    for (const p of parts) langs.add(p)
  }
  return [...langs].slice(0, 10)
}

// ── Summary ───────────────────────────────────────────────────────────────────

function parseSummary(lines: string[]): string | null {
  return lines.join(' ').trim().slice(0, 1200) || null
}

// ── Certifications ────────────────────────────────────────────────────────────

function parseCertifications(lines: string[]): string[] {
  return lines
    .map((l) => l.replace(/^[-•·]\s*/, '').trim())
    .filter((l) => l.length > 2 && l.length < 120)
    .slice(0, 10)
}

// ── Main entry point ──────────────────────────────────────────────────────────

/**
 * @description Parses the raw text of a CV into structured fields (contact info, summary, skills, experience, education, etc.).
 * @param {string} rawText - Plain text extracted from a CV PDF.
 * @returns {ExtractedCVData} Structured CV data with detected sections and any extraction warnings.
 */
export function parseCVStructure(rawText: string): ExtractedCVData {
  const sections = splitIntoSections(rawText)
  const sectionMap: Record<string, string[]> = {}
  for (const s of sections) {
    // Merge duplicate section names (can happen with multi-column PDFs)
    sectionMap[s.name] = [...(sectionMap[s.name] ?? []), ...s.lines]
  }

  const headerLines = sectionMap['header'] ?? []
  const fullText = rawText

  const detectedSections = sections
    .map((s) => s.name)
    .filter((n) => n !== 'header')
    .filter((n, i, arr) => arr.indexOf(n) === i) // dedupe

  return {
    fullName: extractName(headerLines),
    email: extractEmail(fullText),
    phone: extractPhone(fullText),
    location: extractLocation(headerLines, fullText),
    linkedInUrl: extractLinkedIn(fullText),
    githubUrl: extractGitHub(fullText),
    portfolioUrl: extractPortfolio(fullText),
    summary: sectionMap['summary'] ? parseSummary(sectionMap['summary']) : null,
    skills: sectionMap['skills'] ? parseSkills(sectionMap['skills']) : [],
    languages: sectionMap['languages'] ? parseLanguages(sectionMap['languages']) : [],
    education: sectionMap['education'] ? parseEducation(sectionMap['education']) : [],
    workExperience: sectionMap['experience'] ? parseExperience(sectionMap['experience']) : [],
    projects: sectionMap['projects'] ? parseProjects(sectionMap['projects']) : [],
    certifications: parseCertifications([
      ...(sectionMap['certifications'] ?? []),
      ...(sectionMap['military'] ?? []),
      ...(sectionMap['volunteer'] ?? []),
    ]),
    rawText: rawText.slice(0, 50_000),
    detectedSections,
    extractionWarnings: [],
  }
}
