import type { ExtractedJobData } from '@/types'
import { stripHtml, extractSkillsFromText, normalizeWorkType } from '../normalizers'
import { load, extractJsonLdJobPosting, pageTitle } from './shared'

/**
 * @description Parses an Ashby (ashbyhq.com / ashby.io) job page, preferring JSON-LD when present and falling back to DOM heuristics; infers company from the subdomain.
 * @param {string} html - Raw HTML of the Ashby job page.
 * @param {string} url - Original job URL, used for company inference and fallback `jobLink`.
 * @returns {Partial<ExtractedJobData>} Extracted fields (title, company, location, work type, description, skills, jobLink).
 */
export function parseAshby(html: string, url: string): Partial<ExtractedJobData> {
  const $ = load(html)

  const jsonLd = extractJsonLdJobPosting($, url)
  if (jsonLd?.jobTitle) return jsonLd

  const jobTitle =
    $('h1').first().text().trim() ||
    pageTitle($)?.split('|')[0]?.trim() ||
    null

  // Ashby uses subdomain: company.ashbyhq.com or jobs.ashbyhq.com/company
  let companyName: string | null = null
  try {
    const { hostname, pathname } = new URL(url)
    if (hostname === 'jobs.ashbyhq.com') {
      const seg = pathname.split('/').filter(Boolean)[0]
      companyName = seg ? seg.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : null
    } else {
      const sub = hostname.replace('.ashbyhq.com', '').replace('.jobs.ashby.io', '')
      companyName = sub.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    }
  } catch { /* ignore */ }

  const location =
    $('[class*="location" i]').first().text().trim() ||
    $('[class*="Location" i]').first().text().trim() ||
    null

  const rawDesc =
    $('[class*="description" i]').first().html() ||
    $('main').html() ||
    null
  const description = rawDesc ? stripHtml(rawDesc).slice(0, 5000) : null

  return {
    jobTitle,
    companyName,
    location,
    workType: normalizeWorkType(null, location, jobTitle),
    description,
    skills: description ? extractSkillsFromText(description) : [],
    jobLink: url,
  }
}
