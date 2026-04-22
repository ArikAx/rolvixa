/**
 * PDF text extraction using pdfjs-dist (Mozilla PDF.js).
 * Runs in Node.js only — 'pdfjs-dist' must be in serverExternalPackages.
 */

import path from 'node:path'
import { pathToFileURL } from 'node:url'

export interface PdfExtractResult {
  text: string
  pageCount: number
  isTextBased: boolean
  warnings: string[]
}

/**
 * @description Extracts plain text from a PDF buffer using pdfjs-dist (Node.js); validates magic bytes, caps at 50 pages and 100k characters.
 * @param {Buffer} buffer - Raw PDF bytes to parse.
 * @returns {Promise<PdfExtractResult>} Extracted text, page count, an isTextBased flag, and any non-fatal warnings.
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<PdfExtractResult> {
  const warnings: string[] = []

  // Quick magic-bytes check — catches cases where the blob returned HTML/error
  if (buffer.length < 10 || buffer.slice(0, 5).toString('ascii') !== '%PDF-') {
    console.error(`[CV Import] Not a valid PDF. Header: "${buffer.slice(0, 8).toString('ascii')}"`)
    return {
      text: '',
      pageCount: 0,
      isTextBased: false,
      warnings: ['The file does not appear to be a valid PDF. Please re-upload and try again.'],
    }
  }

  try {
    // Use the legacy CJS build — the default ESM build requires browser globals
    // (DOMMatrix etc.) that don't exist in Node.js.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs') as any

    // Node.js uses worker_threads — point to the actual worker file via file:// URL
    const workerPath = path.resolve(process.cwd(), 'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs')
    pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).toString()

    const data = new Uint8Array(buffer)

    const loadingTask = pdfjs.getDocument({
      data,
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
      verbosity: 0,
    })

    const pdf = await loadingTask.promise
    console.log(`[CV Import] pdfjs-dist: ${pdf.numPages} page(s)`)

    const pageTexts: string[] = []

    for (let i = 1; i <= Math.min(pdf.numPages, 50); i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()

      const pageText = content.items
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((item: any) => ('str' in item ? (item.str as string) : ''))
        .join(' ')

      pageTexts.push(pageText)
    }

    const text = pageTexts.join('\n').replaceAll(/[ \t]{2,}/g, ' ').trim()
    console.log(`[CV Import] Extracted ${text.length} chars`)

    const isTextBased = text.length > 50

    if (!isTextBased) {
      warnings.push(
        'This PDF appears to be scanned or image-based — no text layer was found. Please fill in the fields manually.'
      )
    }

    return {
      text: text.slice(0, 100_000),
      pageCount: pdf.numPages,
      isTextBased,
      warnings,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[CV Import] pdfjs-dist error:', msg)
    return {
      text: '',
      pageCount: 0,
      isTextBased: false,
      warnings: [`PDF parsing failed: ${msg}. Please fill in the fields manually.`],
    }
  }
}
