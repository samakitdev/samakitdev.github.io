import { readFileSync } from 'node:fs'
import { PDFDocument } from '@cantoo/pdf-lib'
import { unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { arrangePdf, imagesToPdf, isProtected, loadPdf, lockPdf, mergePdfs, parseRanges, splitPdf, unlockPdf, zipFiles } from '@/utils/pdf'

/** A PDF whose page widths identify its pages. */
async function make(name: string, widths: number[]) {
  const doc = await PDFDocument.create()
  widths.forEach((w) => doc.addPage([w, 500]))
  return { name, bytes: await doc.save() }
}
const widths = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth())

// A 2×1 pixel PNG.
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAC0lEQVR4nGNgQAcAABIAAeRVjecAAAAASUVORK5CYII='), (c) => c.charCodeAt(0))

describe('parseRanges', () => {
  it('reads pages, open ranges and counting down', () => {
    expect(parseRanges('1-3, 5, 4-', 5)).toEqual([[0, 1, 2], [4], [3, 4]])
    expect(parseRanges('-2,3-1', 5)).toEqual([[0, 1], [2, 1, 0]])
  })
  it('rejects what is not in the file', () => {
    for (const bad of ['', '0', '6', '1-9', 'a', '-', '1--2']) expect(() => parseRanges(bad, 5), bad).toThrow()
  })
})

describe('PDF editing', () => {
  it('merges files in order', async () => {
    expect(await widths(await mergePdfs([await make('a', [101, 102]), await make('b', [201])]))).toEqual([101, 102, 201])
  })
  it('splits into one file per group', async () => {
    const parts = await splitPdf(await make('a', [101, 102, 103]), [[2, 0], [1]])
    expect(await Promise.all(parts.map(widths))).toEqual([[103, 101], [102]])
  })
  it('reorders, drops and rotates pages', async () => {
    const out = await arrangePdf(await make('a', [101, 102, 103]), [{ index: 2, rotation: 270 }, { index: 0, rotation: 0 }])
    const pages = (await PDFDocument.load(out)).getPages()
    expect(pages.map((p) => p.getWidth())).toEqual([103, 101])
    expect(pages.map((p) => p.getRotation().angle)).toEqual([270, 0])
  })
  it('sizes pages for images', async () => {
    const image = { bytes: PNG, type: 'png' as const }
    const fit = (await PDFDocument.load(await imagesToPdf([image], 'fit', 10))).getPage(0).getSize()
    expect(fit).toEqual({ width: 22, height: 21 })
    const a4 = (await PDFDocument.load(await imagesToPdf([image, image], 'a4', 0))).getPages()
    expect(a4).toHaveLength(2)
    expect(a4[0].getWidth()).toBeGreaterThan(a4[0].getHeight()) // a wide image turns the page
  })
  it('explains locked and broken files', async () => {
    const locked = await PDFDocument.create()
    locked.addPage()
    locked.encrypt({ userPassword: 'x', ownerPassword: 'y' })
    await expect(loadPdf({ name: 'l.pdf', bytes: await locked.save() })).rejects.toThrow('l.pdf is password-protected')
    for (const text of ['hello', '%PDF-1.7\njunk']) {
      await expect(loadPdf({ name: 'x.pdf', bytes: new TextEncoder().encode(text) })).rejects.toThrow('not a readable PDF')
    }
  })
  it('packs files into a ZIP', () => {
    const zip = zipFiles([{ name: 'a.pdf', bytes: new Uint8Array([1, 2]) }])
    expect(unzipSync(zip)['a.pdf']).toEqual(new Uint8Array([1, 2]))
  })
})

describe('unlocking', () => {
  // Encrypted with Ghostscript (RC4) and qpdf via pikepdf (AES), not with the library under test.
  const fixture = (name: string) => ({ name: `${name}.pdf`, bytes: new Uint8Array(readFileSync(`tests/fixtures/${name}.pdf`)) })

  it.each([
    ['locked-rc4', 'open123'],
    ['locked-aes128', 'open123'],
    ['locked-aes256', 'pässword €'],
    ['locked-restricted', ''],
    // Compressed objects and a cross-reference stream, the usual layout since PDF 1.5.
    ['locked-xref-stream', 'open123'],
  ])('removes the protection from %s', async (name, password) => {
    expect(await isProtected(fixture(name))).toBe(true)
    for (const key of [password, 'owner456']) {
      const bytes = await unlockPdf(fixture(name), key)
      expect(await isProtected({ name, bytes })).toBe(false)
      expect((await loadPdf({ name, bytes })).getPageCount()).toBe(2)
    }
  })
  it('refuses a wrong or missing password', async () => {
    await expect(unlockPdf(fixture('locked-aes256'), 'nope')).rejects.toThrow('not right')
    await expect(unlockPdf(fixture('locked-aes128'), '')).rejects.toThrow('Enter the password')
  })
  it('sees that an ordinary file is not protected', async () => {
    expect(await isProtected(fixture('unlocked'))).toBe(false)
  })
})

describe('locking', () => {
  const plain = () => ({ name: 'a.pdf', bytes: new Uint8Array(readFileSync('tests/fixtures/unlocked.pdf')) })
  const all = { printing: true, copying: true, editing: true }

  it('needs the password to open, and Unlock PDF reverses it', async () => {
    const locked = { name: 'a.pdf', bytes: await lockPdf(plain(), 'pässword €', all) }
    expect(await isProtected(locked)).toBe(true)
    await expect(unlockPdf(locked, 'nope')).rejects.toThrow('not right')
    await expect(unlockPdf(locked, '')).rejects.toThrow('Enter the password')
    const opened = await unlockPdf(locked, 'pässword €')
    expect((await loadPdf({ name: 'a.pdf', bytes: opened })).getPageCount()).toBe(2)
  })
  it('refuses an empty or over-long password and a file already protected', async () => {
    await expect(lockPdf(plain(), '', all)).rejects.toThrow('Enter a password')
    await expect(lockPdf(plain(), 'é'.repeat(64), all)).rejects.toThrow('shorter')
    const restricted = { name: 'r.pdf', bytes: new Uint8Array(readFileSync('tests/fixtures/locked-restricted.pdf')) }
    await expect(lockPdf(restricted, 'x', all)).rejects.toThrow('Unlock PDF')
  })
})
