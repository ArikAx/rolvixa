import type { ExtractedJobData } from '@/types'
import { stripHtml, extractSkillsFromText, normalizeWorkType } from '../normalizers'
import { load, extractJsonLdJobPosting, pageTitle, ogMeta } from './shared'

/**
 * @description Generic fallback parser for unknown ATS pages: tries JSON-LD first, then heuristics over h1/og:tags/main-content selectors.
 * @param {string} html - Raw HTML of the job page.
 * @param {string} url - Original job URL, returned as `jobLink`.
 * @returns {Partial<ExtractedJobData>} Best-effort extracted fields plus warnings flagging missing values.
 */
export function parseGenericHtml(html: string, url: string): Partial<ExtractedJobData> {
  const $ = load(html)

  // Always try JSON-LD first — it's the most reliable
  const jsonLd = extractJsonLdJobPosting($, url)
  if (jsonLd?.jobTitle) return { ...jsonLd, extractionWarnings: [] }

  // Generic heuristics
  const jobTitle =
    $('h1').first().text().trim() ||
    ogMeta($, 'title') ||
    pageTitle($)?.split(/[-–|]/)[0]?.trim() ||
    null

  const companyName =
    ogMeta($, 'site_name') ||
    $('[class*="company" i]').first().text().trim() ||
    $('[itemprop="name"]').first().text().trim() ||
    null

  const location =
    $('[class*="location" i]').first().text().trim() ||
    $('[itemprop="addressLocality"]').first().text().trim() ||
    null

  // Try to find the main job content area
  const contentSelectors = [
    '[class*="job-description" i]',
    '[class*="job-detail" i]',
    '[class*="job-content" i]',
    '[class*="posting-content" i]',
    'article',
    'main',
    '[role="main"]',
  ]
  let rawDesc: string | null = null
  for (const sel of contentSelectors) {
    const el = $(sel).first()
    if (el.length && el.text().length > 100) {
      rawDesc = el.html()
      break
    }
  }
  const description = rawDesc ? stripHtml(rawDesc).slice(0, 5000) : null

  const warnings: string[] = []
  if (!jobTitle) warnings.push('Could not extract job title automatically.')
  if (!description) warnings.push('Could not extract job description automatically.')

  return {
    jobTitle,
    companyName,
    location,
    workType: normalizeWorkType(null, location, jobTitle),
    description,
    skills: description ? extractSkillsFromText(description) : [],
    jobLink: url,
    extractionWarnings: warnings,
  }
}
