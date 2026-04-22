import type { CVImportResult } from '@/types'
import { extractTextFromPdf } from './cv-parsers/pdf-text'
import { parseCVStructure } from './cv-parsers/cv-structure'

const MAX_PDF_BYTES = 10 * 1024 * 1024 // 10 MB
const FETCH_TIMEOUT_MS = 15_000

/**
 * @description Downloads a PDF from a Vercel Blob URL using the supplied auth token, then runs CV extraction on it.
 * @param {string} fileUrl - Fully-qualified Vercel Blob URL of the source PDF.
 * @param {string} blobToken - Bearer token used to authenticate against the private blob store.
 * @returns {Promise<CVImportResult>} Extracted CV data, raw text, and warnings; `success: false` only on fetch failure.
 */
export async function importCVFromUrl(
  fileUrl: string,
  blobToken: string
): Promise<CVImportResult> {
  let buffer: Buffer
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

    try {
      const res = await fetch(fileUrl, {
        headers: { Authorization: `Bearer ${blobToken}` },
        signal: controller.signal,
      })

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`)
      }

      const contentType = res.headers.get('content-type') ?? ''
      console.log(`[CV Import] Fetched blob — status: ${res.status}, content-type: ${contentType}`)

      const arrayBuf = await res.arrayBuffer()
      console.log(`[CV Import] Buffer size: ${arrayBuf.byteLength} bytes`)

      if (arrayBuf.byteLength === 0) {
        throw new Error('Empty response from blob storage')
      }
      if (arrayBuf.byteLength > MAX_PDF_BYTES) {
        throw new Error('PDF file too large (max 10 MB)')
      }

      buffer = Buffer.from(arrayBuf)
    } finally {
      clearTimeout(timer)
    }
  } catch (err) {
    return {
      success: false,
      data: {},
      rawText: '',
      warnings: [],
      error: `Could not fetch PDF: ${err instanceof Error ? err.message : 'Unknown error'}`,
    }
  }

  return importCVFromBuffer(buffer)
}

/**
 * @description Extracts text and structured CV fields from an in-memory PDF buffer; returns partial success with warnings when text extraction fails (e.g. scanned PDFs).
 * @param {Buffer} buffer - Raw bytes of the PDF document to parse.
 * @returns {Promise<CVImportResult>} Structured CV data, raw extracted text, and any warnings (always `success: true`).
 */
export async function importCVFromBuffer(buffer: Buffer): Promise<CVImportResult> {
  const { text, isTextBased, warnings: pdfWarnings } = await extractTextFromPdf(buffer)

  const allWarnings = [...pdfWarnings]

  // If no text was extracted we still return partial success so the user
  // gets the review panel with warnings instead of a hard error.
  if (!text) {
    if (!isTextBased) {
      allWarnings.push('OCR is not available for scanned PDFs. Please fill in the fields manually.')
    }
    return {
      success: true, // partial — let the user edit manually
      data: {},
      rawText: '',
      warnings: allWarnings,
      error: null,
    }
  }

  const structured = parseCVStructure(text)
  allWarnings.push(...structured.extractionWarnings)

  return {
    success: true,
    data: structured,
    rawText: text,
    warnings: allWarnings,
    error: null,
  }
}
