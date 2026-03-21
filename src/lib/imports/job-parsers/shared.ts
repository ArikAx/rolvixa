import { load } from 'cheerio'
import type { CheerioAPI } from 'cheerio'
import { parseJsonLdJobPosting } from '../normalizers'
import type { ExtractedJobData } from '@/types'

export { load }
export type { CheerioAPI }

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

/** Extract the page <title> cleaned up */
export function pageTitle($: CheerioAPI): string | null {
  return $('title').first().text().trim() || null
}

/** Extract OG meta tag value */
export function ogMeta($: CheerioAPI, property: string): string | null {
  return (
    $(`meta[property="og:${property}"]`).attr('content')?.trim() ||
    $(`meta[name="${property}"]`).attr('content')?.trim() ||
    null
  )
}
