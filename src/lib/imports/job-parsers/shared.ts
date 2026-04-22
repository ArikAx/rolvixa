import { load } from 'cheerio'
import type { CheerioAPI } from 'cheerio'
import { parseJsonLdJobPosting } from '../normalizers'
import type { ExtractedJobData } from '@/types'

export { load }
export type { CheerioAPI }

/**
 * @description Walks all `<script type="application/ld+json">` blocks on the page and returns the first valid JobPosting it finds.
 * @param {CheerioAPI} $ - Cheerio root API for the loaded HTML document.
 * @param {string} url - Page URL forwarded to the JSON-LD job-posting parser.
 * @returns {Partial<ExtractedJobData> | null} Parsed job data, or `null` when no JobPosting JSON-LD is present or all blocks are malformed.
 */
/** Try to find and parse a JSON-LD JobPosting in the page */
export function extractJsonLdJobPosting(
  $: CheerioAPI,
  url: string
): Partial<ExtractedJobData> | null {
  const scripts = $('script[type="application/ld+json"]')
  for (let i = 0; i < scripts.length; i++) {
    try {
      const raw = $(scripts[i]).html()
      if (!raw) continue
      const data = JSON.parse(raw)
      // Handle arrays of schemas
      const items: unknown[] = Array.isArray(data) ? data : [data]
      for (const item of items) {
        if (
          typeof item === 'object' &&
          item !== null &&
          (item as Record<string, unknown>)['@type'] === 'JobPosting'
        ) {
          return parseJsonLdJobPosting(item as Record<string, unknown>, url)
        }
      }
    } catch {
      // malformed JSON — skip
    }
  }
  return null
}

/**
 * @description Returns the trimmed text of the document `<title>` element, or `null` when missing/empty.
 * @param {CheerioAPI} $ - Cheerio root API for the loaded HTML document.
 * @returns {string | null} Cleaned page title, or `null` if not present.
 */
/** Extract the page <title> cleaned up */
export function pageTitle($: CheerioAPI): string | null {
  return $('title').first().text().trim() || null
}

/**
 * @description Reads the value of an Open Graph (`<meta property="og:...">`) or generic `<meta name="...">` tag.
 * @param {CheerioAPI} $ - Cheerio root API for the loaded HTML document.
 * @param {string} property - Meta property name without the `og:` prefix.
 * @returns {string | null} The trimmed `content` attribute value, or `null` when neither tag is present.
 */
/** Extract OG meta tag value */
export function ogMeta($: CheerioAPI, property: string): string | null {
  return (
    $(`meta[property="og:${property}"]`).attr('content')?.trim() ||
    $(`meta[name="${property}"]`).attr('content')?.trim() ||
    null
  )
}
