import type { ExtractedJobData } from '@/types'
import { stripHtml, extractSkillsFromText, normalizeWorkType } from '../normalizers'
import { load, extractJsonLdJobPosting, pageTitle, ogMeta } from './shared'

/**
 * @description Parses a Workday-hosted job page; uses JSON-LD when present and warns when the SPA HTML is too sparse for reliable extraction.
 * @param {string} html - Raw HTML of the Workday job page (often minimal because it's an SPA shell).
 * @param {string} url - Original job URL, used for company-from-subdomain inference and `jobLink`.
 * @returns {Partial<ExtractedJobData>} Extracted fields plus warnings when JS-rendered content is missing.
 */
export function parseWorkday(html: string, url: string): Partial<ExtractedJobData> {
  const $ = load(html)

  // Workday may have JSON-LD in some implementations
  const jsonLd = extractJsonLdJobPosting($, url)
  if (jsonLd?.jobTitle) return jsonLd

  // Workday is a heavy SPA — HTML may be minimal; use whatever is available
  const jobTitle =
    $('[data-automation-id="jobPostingHeader"]').first().text().trim() ||
    $('h1').first().text().trim() ||
    ogMeta($, 'title') ||
    pageTitle($)?.split('|')[0]?.trim() ||
    null

  // Extract company from subdomain: company.myworkdayjobs.com
  let companyName: string | null = null
  try {
    const sub = new URL(url).hostname.split('.')[0]
    companyName = sub.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  } catch { /* ignore */ }

  const location =
    $('[data-automation-id="locationSearchInput"]').first().text().trim() ||
    $('[class*="location" i]').first().text().trim() ||
    ogMeta($, 'description')?.match(/\b(remote|[\w\s]+,\s*\w+)\b/i)?.[1] ||
    null

  const rawDesc =
    $('[data-automation-id="jobPostingDescription"]').html() ||
    $('[class*="description" i]').first().html() ||
    null
  const description = rawDesc ? stripHtml(rawDesc).slice(0, 5000) : null

  const warnings: string[] = []
  if (!jobTitle && !description) {
    warnings.push('Workday pages are JavaScript-rendered. If fields are empty, try pasting the job description manually.')
  }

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
