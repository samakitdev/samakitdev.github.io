import { degrees, EncryptedPDFError, PDFDict, PDFDocument, PDFName, PDFRawStream, type PDFPage } from '@cantoo/pdf-lib'
import { zipSync } from 'fflate'

export interface NamedFile {
  name: string
  bytes: Uint8Array
}

export async function loadPdf({ name, bytes }: NamedFile): Promise<PDFDocument> {
  try {
    const doc = await PDFDocument.load(bytes)
    doc.getPageCount() // a damaged file can load and only fail here
    return doc
  } catch (e) {
    const reason = e instanceof EncryptedPDFError
      ? 'is password-protected. Use Unlock PDF first.'
      : 'is not a readable PDF.'
    throw new Error(`${name} ${reason}`, { cause: e })
  }
}

/** Whether the file has a password to open it, or restrictions on what may be done with it. */
export async function isProtected({ name, bytes }: NamedFile): Promise<boolean> {
  try {
    return (await PDFDocument.load(bytes)).isEncrypted
  } catch (e) {
    if (e instanceof EncryptedPDFError) return true
    throw new Error(`${name} is not a readable PDF.`, { cause: e })
  }
}

/**
 * The library decrypts but keeps the encryption record and any old cross-reference stream that
 * points to it. Saved like that, the copy can still be taken for a protected file.
 */
function removeEncryptionLeftovers(doc: PDFDocument) {
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    const oldIndex = object instanceof PDFRawStream && object.dict.get(PDFName.of('Type')) === PDFName.of('XRef')
    const record = object instanceof PDFDict && object.get(PDFName.of('Filter')) === PDFName.of('Standard')
    if (oldIndex || record) doc.context.delete(ref)
  }
}

/**
 * Saves a copy without encryption. The right password is needed: either the one that opens the
 * file or the owner's. A file that only restricts printing or copying opens with none.
 */
export async function unlockPdf({ name, bytes }: NamedFile, password: string): Promise<Uint8Array> {
  try {
    const doc = await PDFDocument.load(bytes, { password })
    removeEncryptionLeftovers(doc)
    return await doc.save()
  } catch (e) {
    const message = (e as Error).message
    if (/password incorrect|needs password/i.test(message)) {
      throw new Error(password ? 'That password is not right.' : 'Enter the password for this file.', { cause: e })
    }
    throw new Error(`${name} could not be unlocked. It may be damaged or use an unsupported kind of protection.`, { cause: e })
  }
}

export interface Allowed {
  printing: boolean
  copying: boolean
  editing: boolean
}

/** Encrypts the file with AES-256, so that the password is needed to open it. */
export async function lockPdf(file: NamedFile, password: string, allowed: Allowed): Promise<Uint8Array> {
  if (!password) throw new Error('Enter a password.')
  // AES-256 PDF passwords are cut off after 127 bytes.
  if (new TextEncoder().encode(password).length > 127) throw new Error('Use a shorter password: 127 bytes at most.')
  if (await isProtected(file)) throw new Error(`${file.name} is already protected. Use Unlock PDF first.`)
  const doc = await loadPdf(file)
  doc.encrypt({
    userPassword: password,
    // A separate random owner password: with the same one, opening the file would lift the limits.
    ownerPassword: Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join(''),
    algorithm: 'AES-256',
    permissions: {
      printing: allowed.printing ? 'highResolution' : false,
      copying: allowed.copying,
      modifying: allowed.editing,
      annotating: allowed.editing,
      fillingForms: allowed.editing,
      documentAssembly: allowed.editing,
      contentAccessibility: true,
    },
  })
  return doc.save()
}

/** "1-3, 5, 8-" → one list of page indexes per comma-separated part. "5-3" counts down. */
export function parseRanges(text: string, pageCount: number): number[][] {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean)
  if (!parts.length) throw new Error('Enter page numbers such as 1-3, 5.')
  return parts.map((part) => {
    const m = /^(\d*)\s*(-?)\s*(\d*)$/.exec(part)
    if (!m || (!m[1] && !m[3])) throw new Error(`"${part}" is not a page or range.`)
    const from = m[1] ? Number(m[1]) : 1
    const to = m[2] ? (m[3] ? Number(m[3]) : pageCount) : from
    for (const page of [from, to]) {
      if (page < 1 || page > pageCount) throw new Error(`There is no page ${page}: the file has ${pageCount}.`)
    }
    const step = from <= to ? 1 : -1
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from - 1 + i * step)
  })
}

async function copyInto(target: PDFDocument, source: PDFDocument, indices: number[]): Promise<PDFPage[]> {
  const pages = await target.copyPages(source, indices)
  pages.forEach((page) => target.addPage(page))
  return pages
}

export async function mergePdfs(files: NamedFile[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create()
  for (const file of files) {
    const source = await loadPdf(file)
    await copyInto(merged, source, source.getPageIndices())
  }
  return merged.save()
}

/** One new PDF for each list of page indexes. */
export async function splitPdf(file: NamedFile, groups: number[][]): Promise<Uint8Array[]> {
  const source = await loadPdf(file)
  const results: Uint8Array[] = []
  for (const indices of groups) {
    const part = await PDFDocument.create()
    await copyInto(part, source, indices)
    results.push(await part.save())
  }
  return results
}

/** Writes the listed pages in the listed order, each turned clockwise by its extra rotation. */
export async function arrangePdf(file: NamedFile, pages: { index: number; rotation: number }[]): Promise<Uint8Array> {
  const source = await loadPdf(file)
  const result = await PDFDocument.create()
  const copied = await copyInto(result, source, pages.map((p) => p.index))
  copied.forEach((page, i) => page.setRotation(degrees((page.getRotation().angle + pages[i].rotation) % 360)))
  return result.save()
}

/** Sizes in points (72 to an inch). */
export const PAGE_SIZES = {
  fit: { label: 'Same as the image', size: null },
  a4: { label: 'A4', size: [595.28, 841.89] },
  letter: { label: 'US Letter', size: [612, 792] },
} as const

export type PageSize = keyof typeof PAGE_SIZES

export async function imagesToPdf(
  images: { bytes: Uint8Array; type: 'jpg' | 'png' }[],
  pageSize: PageSize,
  margin: number,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  for (const { bytes, type } of images) {
    const image = type === 'jpg' ? await doc.embedJpg(bytes) : await doc.embedPng(bytes)
    const fixed = PAGE_SIZES[pageSize].size
    // A fixed page is turned to landscape for a wide image.
    const [width, height] = !fixed
      ? [image.width + margin * 2, image.height + margin * 2]
      : image.width > image.height ? [fixed[1], fixed[0]] : fixed
    const scale = Math.min((width - margin * 2) / image.width, (height - margin * 2) / image.height)
    const w = image.width * scale
    const h = image.height * scale
    doc.addPage([width, height]).drawImage(image, { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h })
  }
  return doc.save()
}

/** PDFs and images are already compressed, so they are only stored. */
export function zipFiles(files: NamedFile[]): Uint8Array {
  return zipSync(Object.fromEntries(files.map((f) => [f.name, f.bytes])), { level: 0 })
}

export const baseName = (name: string) => name.replace(/\.[^.]*$/, '') || name
