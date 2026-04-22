import type { ExtractedJobData } from '@/types'
import { stripHtml, companyFromPathSegment, extractSkillsFromText, normalizeWorkType } from '../normalizers'
import { load, extractJsonLdJobPosting, pageTitle } from './shared'

/**
 * @description Parses a Greenhouse-hosted job page, preferring JSON-LD and falling back to Greenhouse-specific CSS selectors.
 * @param {string} html - Raw HTML of the Greenhouse job page.
 * @param {string} url - Original job URL, used for company-from-path fallback and `jobLink`.
 * @returns {Partial<ExtractedJobData>} Extracted fields (title, company, location, description, work type, skills, jobLink).
 */
export function parseGreenhouse(html: string, url: string): Partial<ExtractedJobData> {
  const $ = load(html)

  // JSON-LD is the most reliable source
  const jsonLd = extractJsonLdJobPosting($, url)
  if (jsonLd?.jobTitle) return jsonLd

  // Greenhouse-specific HTML selectors
  const jobTitle =
    $('h1.app-title').first().text().trim() ||
    $('.posting-headline h2').first().text().trim() ||
    $('[data-mapped="true"] h2').first().text().trim() ||
    pageTitle($)?.split(' - ')[0]?.trim() ||
    null

  const companyName =
    $('[class*="company-name"]').first().text().trim() ||
    companyFromPathSegment(url, 0) ||
    null

  const location =
    $('.location').first().text().trim() ||
    $('[class*="location"]').first().text().trim() ||
    null

  const rawDesc =
    $('#content').html() ||
    $('[class*="job-post-content"]').html() ||
    $('.section.page-centered').html() ||
    null
  const description = rawDesc ? stripHtml(rawDesc).slice(0, 5000) : null

  return {
    jobTitle,
    companyName,
    location,
    description,
    workType: normalizeWorkType(null, location, jobTitle),
    skills: description ? extractSkillsFromText(description) : [],
    jobLink: url,
  }
}
