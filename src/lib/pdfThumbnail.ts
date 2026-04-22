/**
 * Client-side PDF thumbnail helpers using pdfjs-dist loaded from CDN.
 *
 * We load pdfjs via a Function-wrapped dynamic import so Next.js's bundler
 * leaves it alone — bundling pdfjs-dist v5's ESM entry breaks with
 * "Object.defineProperty called on non-object".
 */

const PDFJS_VERSION = '5.5.207'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pdfjsPromise: Promise<any> | null = null

/**
 * @description Lazily loads the pdfjs-dist module from unpkg via a Function-wrapped dynamic import (bypassing Next.js bundling) and configures the worker; cached so repeat calls reuse the same module.
 * @returns {Promise<any>} The initialized pdfjs module with `GlobalWorkerOptions.workerSrc` set.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loadPdfjs(): Promise<any> {
  if (pdfjsPromise) return pdfjsPromise
  const cdnImport = new Function('u', 'return import(u)') as (u: string) => Promise<unknown>
  pdfjsPromise = cdnImport(`https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`).then((mod) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfjs: any = (mod as any).default ?? mod
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`
    return pdfjs
  })
  return pdfjsPromise
}

/**
 * @description Renders the first page of a PDF (from a File or raw ArrayBuffer) into an off-screen canvas and returns a PNG `Blob`.
 * @param {File | ArrayBuffer} source - PDF source — either a browser `File` or a raw `ArrayBuffer` of the document.
 * @param {number} [targetWidth=480] - Target width in pixels (height scales proportionally to the page aspect ratio).
 * @returns {Promise<Blob | null>} A PNG blob of the rendered page, or `null` when rendering fails.
 */
/** Render page 1 of a PDF (from a File or ArrayBuffer) into a canvas and return a PNG blob. */
export async function generateThumbnailBlob(source: File | ArrayBuffer, targetWidth = 480): Promise<Blob | null> {
  try {
    const pdfjs = await loadPdfjs()
    const buf = source instanceof File ? await source.arrayBuffer() : source
    const pdf = await pdfjs.getDocument({ data: buf }).promise
    const page = await pdf.getPage(1)

    const baseViewport = page.getViewport({ scale: 1 })
    const scale = targetWidth / baseViewport.width
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    await page.render({ canvasContext: ctx, viewport, canvas }).promise

    return await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png', 0.9)
    })
  } catch (err) {
    console.warn('Thumbnail generation failed:', err)
    return null
  }
}

/**
 * @description Renders the first page of a PDF and returns it as a base64 `data:` URL — useful for inline previews without an upload step.
 * @param {File | ArrayBuffer} source - PDF source — either a browser `File` or a raw `ArrayBuffer` of the document.
 * @param {number} [targetWidth=480] - Target width in pixels (height scales proportionally).
 * @returns {Promise<string | null>} A `data:image/png;base64,...` URL, or `null` when rendering or encoding fails.
 */
/** Render page 1 directly to a data URL (no upload needed — useful for on-the-fly previews). */
export async function generateThumbnailDataUrl(source: File | ArrayBuffer, targetWidth = 480): Promise<string | null> {
  const blob = await generateThumbnailBlob(source, targetWidth)
  if (!blob) return null
  return await new Promise<string | null>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(blob)
  })
}
