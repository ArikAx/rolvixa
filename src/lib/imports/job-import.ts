import type { JobImportResult, ExtractedJobData, ExtractionConfidence } from '@/types'
import { detectJobSource, isRestrictedSource, validateJobUrl } from './source-detector'
import { parseGreenhouse } from './job-parsers/greenhouse'
import { parseLever } from './job-parsers/lever'
import { parseAshby } from './job-parsers/ashby'
import { parseWorkday } from './job-parsers/workday'
import { parseGenericHtml } from './job-parsers/generic-html'
import { parseJobText } from './job-parsers/manual-text'

const FETCH_TIMEOUT_MS = 12_000
const MAX_RESPONSE_BYTES = 3 * 1024 * 1024 // 3 MB

/** Fetch a job page safely with timeout and size cap */
async function safeFetchPage(url: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,*/*',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    })

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }

    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('html') && !contentType.includes('text')) {
      throw new Error('Response is not HTML')
    }

    // Stream with size cap
    const reader = res.body?.getReader()
    if (!reader) return await res.text()

    const chunks: Uint8Array[] = []
    let totalBytes = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        totalBytes += value.byteLength
        if (totalBytes > MAX_RESPONSE_BYTES) {
          reader.cancel()
          break
        }
        chunks.push(value)
      }
    }
    return new TextDecoder().decode(
      chunks.reduce((acc, c) => {
        const merged = new Uint8Array(acc.length + c.length)
        merged.set(acc)
        merged.set(c, acc.length)
        return merged
      }, new Uint8Array())
    )
  } finally {
    clearTimeout(timer)
  }
}

/** Score how complete extracted data is */
function scoreConfidence(data: Partial<ExtractedJobData>): ExtractionConfidence {
  let score = 0
  if (data.jobTitle) score++
  if (data.companyName) score++
  if (data.location) score++
  if (data.description && data.description.length > 100) score++
  if (data.workType) score++
  if (score >= 4) return 'high'
  if (score >= 2) return 'medium'
  return 'low'
}

/**
 * @description Imports a job posting from a public URL: validates the URL, detects the source ATS, fetches the page, parses fields, and scores extraction confidence.
 * @param {string} url - Public job-posting URL.
 * @returns {Promise<JobImportResult>} Extraction result with mode, source type, parsed data, raw HTML excerpt, warnings, and any error.
 */
export async function importFromJobLink(url: string): Promise<JobImportResult> {
  const urlError = validateJobUrl(url)
  if (urlError) {
    return {
      success: false,
      mode: 'auto',
      sourceType: 'unknown',
      data: { jobLink: url },
      rawText: null,
      warnings: [],
      error: urlError,
    }
  }

  const sourceType = detectJobSource(url)

  // Restricted sources → manual-assist mode
  if (isRestrictedSource(sourceType)) {
    return {
      success: true,
      mode: 'manual_assist',
      sourceType,
      data: { jobLink: url, sourceType, manualAssistRequired: true },
      rawText: null,
      warnings: [],
      error: null,
    }
  }

  // Fetch the page
  let html: string
  try {
    html = await safeFetchPage(url)
  } catch (err) {
    return {
      success: false,
      mode: 'auto',
      sourceType,
      data: { jobLink: url, sourceType },
      rawText: null,
      warnings: [],
      error: `Could not fetch the page: ${err instanceof Error ? err.message : 'Unknown error'}`,
    }
  }

  // Parse by source
  let partial: Partial<ExtractedJobData>
  try {
    switch (sourceType) {
      case 'greenhouse':
        partial = parseGreenhouse(html, url)
        break
      case 'lever':
        partial = parseLever(html, url)
        break
      case 'ashby':
        partial = parseAshby(html, url)
        break
      case 'workday':
        partial = parseWorkday(html, url)
        break
      default:
        partial = parseGenericHtml(html, url)
    }
  } catch {
    partial = parseGenericHtml(html, url)
  }

  const warnings = partial.extractionWarnings ?? []
  const confidence = scoreConfidence(partial)
  if (confidence === 'low') warnings.push('Low extraction confidence — please review all fields.')

  const data: Partial<ExtractedJobData> = {
    ...partial,
    sourceType,
    extractionConfidence: confidence,
    extractionWarnings: warnings,
    manualAssistRequired: false,
  }

  return {
    success: true,
    mode: 'auto',
    sourceType,
    data,
    rawText: html.slice(0, 10000),
    warnings,
    error: null,
  }
}

/**
 * @description Parses a job description pasted as plain text, optionally enriched with a source URL for ATS detection.
 * @param {string} rawText - Plain-text job description provided by the user.
 * @param {string | null | undefined} url - Optional source URL used to detect the originating ATS.
 * @returns {JobImportResult} Extraction result with mode, source type, parsed data, raw text, warnings, and any error.
 */
export function importFromJobText(
  rawText: string,
  url?: string | null
): JobImportResult {
  const sourceType = url ? detectJobSource(url) : ('unknown' as const)
  const partial = parseJobText(rawText, url)
  const confidence = scoreConfidence(partial)
  const warnings = partial.extractionWarnings ?? []

  return {
    success: true,
    mode: 'auto',
    sourceType,
    data: {
      ...partial,
      sourceType,
      extractionConfidence: confidence,
      extractionWarnings: warnings,
      manualAssistRequired: false,
    },
    rawText,
    warnings,
    error: null,
  }
}
