import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { degrees, PDFDocument } from '@cantoo/pdf-lib'
import { describe, expect, it } from 'vitest'
import { fillForm, readForm } from '@/utils/pdfForm'
import { addPageNumbers, addWatermark, placeImage, view } from '@/utils/pdfStamp'

// A black 2×1 pixel PNG.
const BLACK = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAC0lEQVR4nGNgQAcAAA4AAUTFE6IAAAAASUVORK5CYII='), (c) => c.charCodeAt(0))

async function blank(rotation = 0, pages = 1) {
  const doc = await PDFDocument.create()
  for (let i = 0; i < pages; i++) doc.addPage([300, 200]).setRotation(degrees(rotation))
  return { name: 'a.pdf', bytes: await doc.save() }
}

describe('view', () => {
  it('maps what is seen to the file, whatever the rotation', async () => {
    const corners = await Promise.all([0, 90, 180, 270].map(async (r) => {
      const page = (await PDFDocument.load((await blank(r)).bytes)).getPage(0)
      return { ...view(page).at(0, 0), size: [view(page).width, view(page).height] }
    }))
    expect(corners).toEqual([
      { x: 0, y: 0, size: [300, 200] },
      { x: 300, y: 0, size: [200, 300] },
      { x: 300, y: 200, size: [300, 200] },
      { x: 0, y: 200, size: [200, 300] },
    ])
  })
})

// Where ink lands is checked by drawing the result with Poppler, where it is installed.
const poppler = (() => {
  try {
    execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
})()

/** Bounding box of dark pixels on page 1, as shares of the page: [left, top, right, bottom]. */
function ink(bytes: Uint8Array): number[] {
  const dir = mkdtempSync(join(tmpdir(), 'stamp-'))
  writeFileSync(join(dir, 'a.pdf'), bytes)
  execFileSync('pdftoppm', ['-r', '72', '-gray', '-f', '1', '-l', '1', '-singlefile', join(dir, 'a.pdf'), join(dir, 'p')])
  const image = readFileSync(join(dir, 'p.pgm'))
  const [header, width, height] = /^P5\n(\d+) (\d+)\n255\n/.exec(image.toString('latin1', 0, 40))!
  const w = Number(width)
  const h = Number(height)
  const box = [1, 1, 0, 0]
  image.subarray(header.length).forEach((value, i) => {
    if (value > 128) return
    const x = (i % w) / w
    const y = Math.floor(i / w) / h
    box[0] = Math.min(box[0], x)
    box[1] = Math.min(box[1], y)
    box[2] = Math.max(box[2], x)
    box[3] = Math.max(box[3], y)
  })
  return box
}

describe.runIf(poppler)('placing on rotated pages', () => {
  it.each([0, 90, 180, 270])('puts a signature where it was shown, page turned %i', async (rotation) => {
    const [left, top, right] = ink(await placeImage(await blank(rotation), BLACK, [{ page: 0, x: 0.1, y: 0.2, width: 0.3 }]))
    expect(left).toBeCloseTo(0.1, 1)
    expect(top).toBeCloseTo(0.2, 1)
    expect(right).toBeCloseTo(0.4, 1)
  })

  it.each([0, 90, 180, 270])('numbers at the bottom right, page turned %i', async (rotation) => {
    const [left, top] = ink(await addPageNumbers(await blank(rotation), { format: 'pageOf', vertical: 'bottom', horizontal: 'right', start: 1, skip: 0, size: 14 }))
    expect(left).toBeGreaterThan(0.5)
    expect(top).toBeGreaterThan(0.75)
  })

  it.each([0, 90])('centres a slanted watermark, page turned %i', async (rotation) => {
    const [left, top, right, bottom] = ink(await addWatermark(await blank(rotation), BLACK, { width: 0.5, opacity: 1, angle: 45, tile: false }))
    expect((left + right) / 2).toBeCloseTo(0.5, 1)
    expect((top + bottom) / 2).toBeCloseTo(0.5, 1)
  })
})

describe('page numbers and watermark', () => {
  it('refuses to skip every page', async () => {
    await expect(addPageNumbers(await blank(0, 2), { format: 'n', vertical: 'top', horizontal: 'center', start: 1, skip: 2, size: 12 })).rejects.toThrow('nothing to number')
  })
  it('keeps the page count', async () => {
    const out = await addWatermark(await blank(0, 3), BLACK, { width: 0.2, opacity: 0.3, angle: 0, tile: true, pages: [1] })
    expect((await PDFDocument.load(out)).getPageCount()).toBe(3)
  })
})

describe('forms', () => {
  async function formFile() {
    const doc = await PDFDocument.create()
    const page = doc.addPage([400, 400])
    const form = doc.getForm()
    form.createTextField('name').addToPage(page, { x: 20, y: 340, width: 200, height: 24 })
    form.createCheckBox('agree').addToPage(page, { x: 20, y: 300, width: 16, height: 16 })
    const radio = form.createRadioGroup('size')
    radio.addOptionToPage('S', page, { x: 20, y: 260, width: 16, height: 16 })
    radio.addOptionToPage('L', page, { x: 60, y: 260, width: 16, height: 16 })
    const dropdown = form.createDropdown('city')
    dropdown.addOptions(['Pune', 'Oslo'])
    dropdown.addToPage(page, { x: 20, y: 220, width: 100, height: 24 })
    const locked = form.createTextField('ref')
    locked.setText('A1')
    locked.enableReadOnly()
    locked.addToPage(page, { x: 20, y: 180, width: 100, height: 24 })
    return { name: 'f.pdf', bytes: await doc.save() }
  }
  const values = { name: 'Ada', agree: true, size: 'L', city: 'Oslo' }

  it('lists what can be filled', async () => {
    const { fields, xfa } = await readForm(await formFile())
    expect(fields.map((f) => [f.name, f.kind])).toEqual([['name', 'text'], ['agree', 'checkbox'], ['size', 'radio'], ['city', 'dropdown']])
    expect(xfa).toBe(false)
  })
  it('saves values that can be read back', async () => {
    const bytes = await fillForm(await formFile(), values, false)
    const { fields } = await readForm({ name: 'f.pdf', bytes })
    expect(Object.fromEntries(fields.map((f) => [f.name, f.value]))).toEqual(values)
  })
  it('flattens into the page', async () => {
    const bytes = await fillForm(await formFile(), values, true)
    expect((await readForm({ name: 'f.pdf', bytes })).fields).toEqual([])
  })
  it('refuses text the font would turn into question marks', async () => {
    await expect(fillForm(await formFile(), { name: 'Ada नम' }, false)).rejects.toThrow('cannot show "न"')
    await expect(fillForm(await formFile(), { name: 'Zoë €5\n“ok”' }, false)).resolves.toBeDefined()
  })
})
