/** Draws PDF pages with pdf.js. Browser only; the library is loaded on first use. */
import type { PDFDocumentProxy } from 'pdfjs-dist'

/** A form field's box, as shares of the page as seen, measured from its top left. */
export interface FieldBox {
  name: string
  left: number
  top: number
  width: number
  height: number
}

export interface RenderablePdf {
  pageCount: number
  fieldBoxes: (index: number) => Promise<FieldBox[]>
  /** Draws one page (counted from 0), turned as the file says. Scale 1 is 72 pixels per inch. */
  render: (index: number, scale: number) => Promise<HTMLCanvasElement>
  close: () => void
}

// Larger canvases fail silently or exhaust memory in some browsers.
const MAX_PIXELS = 40_000_000

export async function openPdf(name: string, bytes: Uint8Array): Promise<RenderablePdf> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const task = pdfjs.getDocument({
    data: bytes.slice(), // pdf.js takes ownership of what it is given
    // JavaScript image decoders (used by many scans): WebAssembly is blocked by our security policy.
    useWasm: false,
    wasmUrl: new URL(`${import.meta.env.BASE_URL}pdfjs/`, window.location.href).href,
  })
  let pdf: PDFDocumentProxy
  try {
    pdf = await task.promise
  } catch (e) {
    const reason = (e as Error).name === 'PasswordException'
      ? 'is password-protected. Use Unlock PDF first.'
      : 'is not a readable PDF.'
    throw new Error(`${name} ${reason}`, { cause: e })
  }
  return {
    pageCount: pdf.numPages,
    async render(index, scale) {
      const page = await pdf.getPage(index + 1)
      const full = page.getViewport({ scale })
      const shrink = Math.min(1, Math.sqrt(MAX_PIXELS / (full.width * full.height)))
      const viewport = shrink < 1 ? page.getViewport({ scale: scale * shrink }) : full
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      await page.render({ canvas, viewport }).promise
      return canvas
    },
    async fieldBoxes(index) {
      const page = await pdf.getPage(index + 1)
      const viewport = page.getViewport({ scale: 1 })
      const annotations = (await page.getAnnotations()) as { subtype: string; fieldName?: string; rect: number[] }[]
      return annotations
        .filter((a) => a.subtype === 'Widget' && a.fieldName)
        .map((a) => {
          const [x1, y1] = viewport.convertToViewportPoint(a.rect[0], a.rect[1]) as number[]
          const [x2, y2] = viewport.convertToViewportPoint(a.rect[2], a.rect[3]) as number[]
          return {
            name: a.fieldName!,
            left: Math.min(x1, x2) / viewport.width,
            top: Math.min(y1, y2) / viewport.height,
            width: Math.abs(x2 - x1) / viewport.width,
            height: Math.abs(y2 - y1) / viewport.height,
          }
        })
    },
    close: () => void task.destroy(),
  }
}

export function canvasBytes(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg'): Promise<Uint8Array<ArrayBuffer>> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      async (blob) =>
        blob ? resolve(new Uint8Array(await blob.arrayBuffer())) : reject(new Error('Could not create the image.')),
      type,
      0.92,
    ),
  )
}
