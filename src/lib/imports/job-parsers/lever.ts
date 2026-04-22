import type { ExtractedJobData } from '@/types'
import { stripHtml, companyFromPathSegment, extractSkillsFromText, normalizeWorkType } from '../normalizers'
import { load, extractJsonLdJobPosting } from './shared'

/**
 * @description Parses a Lever-hosted job page using JSON-LD when available, otherwise Lever-specific data-qa selectors.
 * @param {string} html - Raw HTML of the Lever job page.
 * @param {string} url - Original job URL, used for company-from-path inference and `jobLink`.
 * @returns {Partial<ExtractedJobData>} Extracted fields (title, company, location, work type, description, skills, jobLink).
 */
export function parseLever(html: string, url: string): Partial<ExtractedJobData> {
  const $ = load(html)

  const jsonLd = extractJsonLdJobPosting($, url)
  if (jsonLd?.jobTitle) return jsonLd

  // Lever HTML structure
  const jobTitle =
    $('[data-qa="posting-name"]').first().text().trim() ||
    $('.posting-headline h2').first().text().trim() ||
    $('h2.posting-headline').first().text().trim() ||
    null

  const companyName = companyFromPathSegment(url, 0)

  const location =
    $('[data-qa="posting-categories"] .location').first().text().trim() ||
    $('.posting-categories .location').first().text().trim() ||
    null

  const rawWorkType =
    $('[data-qa="posting-categories"] .workplaceTypes').first().text().trim() ||
    $('.posting-categories .workplaceTypes').first().text().trim() ||
    null

  const rawDesc =
    $('[data-qa="job-description"]').html() ||
    $('.section-wrapper').html() ||
    null
  const description = rawDesc ? stripHtml(rawDesc).slice(0, 5000) : null

  return {
    jobTitle,
    companyName,
    location,
    workType: normalizeWorkType(rawWorkType, location, jobTitle),
    description,
    skills: description ? extractSkillsFromText(description) : [],
    jobLink: url,
  }
}
