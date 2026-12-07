import { describe, expect, it } from 'vitest'
import { filterPersisted } from '@/lib/persistFilter'
import { decodeHeic, type HeifImage, type HeifLibrary } from '@/utils/heic'
import { outputName, outputType, sizeChange, targetSize, type Resize } from '@/utils/image'
import { countText, duration } from '@/utils/wordCount'

describe('countText', () => {
  it('counts an empty text as nothing', () => {
    expect(countText('  \n ')).toMatchObject({ words: 0, charactersNoSpaces: 0, sentences: 0, paragraphs: 0 })
  })
  it('counts words, sentences and paragraphs', () => {
    expect(countText("It's a well-known fact: 3.14 is pi. Really?\n\nYes — it is.")).toMatchObject({
      words: 11,
      sentences: 3,
      paragraphs: 2,
    })
  })
  it('counts an emoji or accented letter as one character, and line breaks as characters', () => {
    expect(countText('👨‍👩‍👧 é\r\nab')).toMatchObject({ characters: 6, charactersNoSpaces: 4 })
  })
  it('splits text written without spaces', () => {
    expect(countText('我喜欢学习中文').words).toBeGreaterThan(1)
  })
  it('formats reading time', () => {
    expect([duration(0, 200), duration(100, 200), duration(400, 200), duration(500, 200)]).toEqual([
      '0 sec', '30 sec', '2 min', '2 min 30 sec',
    ])
  })
})

describe('image sizes and names', () => {
  const resize = (patch: Partial<Resize>): Resize => ({ mode: 'pixels', percent: 50, width: null, height: null, keepRatio: true, ...patch })

  it('works out the new size', () => {
    expect(targetSize(4000, 3000, resize({ mode: 'none' }))).toEqual({ width: 4000, height: 3000 })
    expect(targetSize(4000, 3000, resize({ mode: 'percent' }))).toEqual({ width: 2000, height: 1500 })
    expect(targetSize(4000, 3000, resize({ width: 800 }))).toEqual({ width: 800, height: 600 })
    expect(targetSize(4000, 3000, resize({ height: 600 }))).toEqual({ width: 800, height: 600 })
    expect(targetSize(4000, 3000, resize({ width: 500, height: 500 }))).toEqual({ width: 500, height: 375 })
    expect(targetSize(4000, 3000, resize({ width: 500, height: 500, keepRatio: false }))).toEqual({ width: 500, height: 500 })
    expect(targetSize(4000, 1, resize({ width: 10 }))).toEqual({ width: 10, height: 1 })
  })
  it('asks for a missing size', () => {
    expect(() => targetSize(10, 10, resize({}))).toThrow()
    expect(() => targetSize(10, 10, resize({ mode: 'percent', percent: 0 }))).toThrow()
  })
  it('picks the format and a name that is not taken', () => {
    expect(outputType('image/webp', 'same')).toBe('image/webp')
    expect(outputType('image/gif', 'same')).toBe('image/png')
    expect(outputType('image/png', 'image/jpeg')).toBe('image/jpeg')
    expect(outputName('IMG.HEIC', 'image/jpeg')).toBe('IMG.jpg')
    expect(outputName('a.png', 'image/jpeg', ['A.jpg', 'a-2.jpg'])).toBe('a-3.jpg')
  })
  it('describes the change in file size', () => {
    expect([sizeChange(100, 40), sizeChange(100, 150), sizeChange(100, 100)]).toEqual(['60% smaller', '50% larger', 'same size'])
  })
})

describe('decodeHeic', () => {
  const library = (images: HeifImage[]): HeifLibrary => ({ HeifDecoder: class { decode = () => images } })
  const image = (width: number, primary: boolean, ok = true): HeifImage => ({
    get_width: () => width,
    get_height: () => 1,
    is_primary: () => primary,
    display: (target, done) => done(ok ? target : null),
  })

  it('returns the main picture', async () => {
    const pixels = await decodeHeic(library([image(1, false), image(2, true)]), new Uint8Array())
    expect(pixels).toMatchObject({ width: 2, height: 1 })
    expect(pixels.data).toHaveLength(8)
  })
  it('explains a file it cannot read', async () => {
    await expect(decodeHeic(library([]), new Uint8Array())).rejects.toThrow('not a HEIC')
    await expect(decodeHeic(library([image(1, true, false)]), new Uint8Array())).rejects.toThrow('damaged')
  })
})

it('does not save word counter text when saving inputs is off', () => {
  const state = JSON.stringify({
    prefs: JSON.stringify({ rememberInputs: false }),
    wordCounterInput: JSON.stringify({ text: 'private' }),
  })
  expect(filterPersisted(state)).not.toContain('private')
})
