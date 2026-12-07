/** Adding things on top of existing pages: page numbers, watermarks and signatures. */
import { degrees, rgb, StandardFonts, type PDFDocument, type PDFPage } from '@cantoo/pdf-lib'
import { loadPdf, type NamedFile } from './pdf'

/**
 * A page as the reader sees it: cropped and rotated. Points are measured from its bottom left
 * corner, and `at` turns one into the file's own coordinates.
 */
export function view(page: PDFPage) {
  const { x, y, width: w, height: h } = page.getCropBox()
  const rotation = ((page.getRotation().angle % 360) + 360) % 360
  const sideways = rotation === 90 || rotation === 270
  return {
    width: sideways ? h : w,
    height: sideways ? w : h,
    rotation,
    at(u: number, v: number) {
      if (rotation === 90) return { x: x + w - v, y: y + u }
      if (rotation === 180) return { x: x + w - u, y: y + h - v }
      if (rotation === 270) return { x: x + v, y: y + h - u }
      return { x: x + u, y: y + v }
    },
  }
}

export const NUMBER_FORMATS = {
  n: { label: '1', text: (n: number) => `${n}` },
  page: { label: 'Page 1', text: (n: number) => `Page ${n}` },
  of: { label: '1 of 5', text: (n: number, total: number) => `${n} of ${total}` },
  pageOf: { label: 'Page 1 of 5', text: (n: number, total: number) => `Page ${n} of ${total}` },
} as const

export interface NumberOptions {
  format: keyof typeof NUMBER_FORMATS
  vertical: 'top' | 'bottom'
  horizontal: 'left' | 'center' | 'right'
  /** The number given to the first numbered page. */
  start: number
  /** Pages left unnumbered at the front, such as a cover. */
  skip: number
  /** Text height in points. */
  size: number
}

export async function addPageNumbers(file: NamedFile, options: NumberOptions): Promise<Uint8Array> {
  const doc = await loadPdf(file)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages().slice(options.skip)
  if (!pages.length) throw new Error('Every page is skipped, so there is nothing to number.')
  const total = options.start + pages.length - 1
  const margin = 28

  pages.forEach((page, i) => {
    const seen = view(page)
    const text = NUMBER_FORMATS[options.format].text(options.start + i, total)
    const width = font.widthOfTextAtSize(text, options.size)
    const u = options.horizontal === 'left' ? margin : options.horizontal === 'right' ? seen.width - margin - width : (seen.width - width) / 2
    const v = options.vertical === 'bottom' ? margin : seen.height - margin - options.size * 0.72
    page.drawText(text, { ...seen.at(u, v), size: options.size, font, color: rgb(0, 0, 0), rotate: degrees(seen.rotation) })
  })
  return doc.save()
}

export interface WatermarkOptions {
  /** Width of the mark as a share of the page width. */
  width: number
  opacity: number
  /** Degrees anticlockwise, as seen. */
  angle: number
  /** Repeat across the page instead of once in the middle. */
  tile: boolean
  pages?: number[]
}

/** Places a PNG over the chosen pages. */
export async function addWatermark(file: NamedFile, png: Uint8Array, options: WatermarkOptions): Promise<Uint8Array> {
  const doc = await loadPdf(file)
  const image = await doc.embedPng(png)
  const all = doc.getPages()
  const radians = (options.angle * Math.PI) / 180

  for (const page of options.pages ? options.pages.map((i) => all[i]) : all) {
    const seen = view(page)
    const width = seen.width * options.width
    const height = (width * image.height) / image.width
    // The image turns about its corner, so find the corner that leaves its middle where wanted.
    const dx = (Math.cos(radians) * width - Math.sin(radians) * height) / 2
    const dy = (Math.sin(radians) * width + Math.cos(radians) * height) / 2
    const columns = options.tile ? [1, 3, 5].map((n) => (n / 6) * seen.width) : [seen.width / 2]
    const rows = options.tile ? [1, 3, 5, 7].map((n) => (n / 8) * seen.height) : [seen.height / 2]
    for (const cx of columns) {
      for (const cy of rows) {
        page.drawImage(image, {
          ...seen.at(cx - dx, cy - dy),
          width,
          height,
          rotate: degrees(seen.rotation + options.angle),
          opacity: options.opacity,
        })
      }
    }
  }
  return doc.save()
}

/** Where something sits on a page, as shares of the page as seen, measured from its top left. */
export interface Placement {
  page: number
  x: number
  y: number
  width: number
}

export async function placeImage(file: NamedFile, png: Uint8Array, placements: Placement[]): Promise<Uint8Array> {
  const doc: PDFDocument = await loadPdf(file)
  const image = await doc.embedPng(png)
  for (const placement of placements) {
    const page = doc.getPage(placement.page)
    const seen = view(page)
    const width = placement.width * seen.width
    const height = (width * image.height) / image.width
    page.drawImage(image, {
      ...seen.at(placement.x * seen.width, seen.height * (1 - placement.y) - height),
      width,
      height,
      rotate: degrees(seen.rotation),
    })
  }
  return doc.save()
}
