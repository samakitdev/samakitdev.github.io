import { describe, expect, it } from 'vitest'
import { decodeText } from '@/utils/base64'
import { describeCron, nextRuns, parseCron } from '@/utils/cron'
import { deepDiff } from '@/utils/differ'
import { computeHash, matchesHash } from '@/utils/hash'
import { CHARACTER_SETS, entropyBits, generatePassword } from '@/utils/password'
import { highlight, MAX_MATCHES, runRegex } from '@/utils/regex'
import { diffLines, diffWords, formatDiff, sideBySide } from '@/utils/textDiff'

describe('runRegex', () => {
  it('lists matches with numbered and named groups', () => {
    const { matches } = runRegex('[(](?:x)(?<year>\\d{4})-(\\d\\d)?', 'g', '(x2026- (x2025-12')
    expect(matches.map((m) => m.index)).toEqual([0, 8])
    expect(matches[0].groups).toEqual([{ name: 'year', value: '2026' }, { name: '2', value: null }])
  })

  it('stops at the first match without g, and replaces', () => {
    const result = runRegex('(a)', '', 'aaa', '$1b')
    expect(result.matches).toHaveLength(1)
    expect(result.replaced).toBe('abaa')
  })

  it('copes with empty matches and limits the count', () => {
    expect(runRegex('x*', 'g', 'ab').matches).toHaveLength(3)
    expect(runRegex('a', 'g', 'a'.repeat(MAX_MATCHES + 1)).truncated).toBe(true)
  })

  it('splits text for highlighting', () => {
    const text = 'one two'
    expect(highlight(text, runRegex('two', 'g', text).matches)).toEqual([
      { text: 'one ', match: false },
      { text: 'two', match: true },
    ])
  })

  it('throws on a bad pattern', () => {
    expect(() => runRegex('(', 'g', '')).toThrow()
  })
})

describe('diffLines', () => {
  it('marks added and removed lines', () => {
    expect(formatDiff(diffLines('a\nb\nc\n', 'a\nc\nd'))).toBe('  a\n- b\n  c\n+ d')
  })

  it('pairs replaced lines side by side', () => {
    const rows = sideBySide(diffLines('a\nb\nc', 'a\nB1\nB2\nc'))
    expect(rows.map((r) => [r.left?.text, r.right?.text])).toEqual([
      ['a', 'a'],
      ['b', 'B1'],
      [undefined, 'B2'],
      ['c', 'c'],
    ])
  })

  it('shows each side as written when a difference is ignored', () => {
    const [row] = sideBySide(diffLines('A', 'a', { ignoreCase: true }))
    expect([row.left?.text, row.right?.text]).toEqual(['A', 'a'])
  })

  it('marks the changed words within a line', () => {
    expect(diffWords('port: 80;', 'port: 8080;')).toEqual({
      left: [{ text: 'port: ', changed: false }, { text: '80', changed: true }, { text: ';', changed: false }],
      right: [{ text: 'port: ', changed: false }, { text: '8080', changed: true }, { text: ';', changed: false }],
    })
  })

  it('follows the ignore options within a line', () => {
    const words = diffWords('A  b x', 'a b y', { ignoreCase: true, ignoreWhitespace: true })
    expect(words?.left).toEqual([{ text: 'A  b ', changed: false }, { text: 'x', changed: true }])
  })

  it('marks nothing within lines that share no words', () => {
    expect(diffWords('alpha beta', 'gamma delta')).toBeNull()
  })

  it('numbers both sides', () => {
    expect(diffLines('x\nz', 'x\ny\nz').at(-1)).toMatchObject({ oldNumber: 2, newNumber: 3 })
  })

  it('can ignore spacing, case and line endings', () => {
    const lines = diffLines('A  b \r\nc', 'a b\nc', { ignoreWhitespace: true, ignoreCase: true })
    expect(lines.every((l) => l.type === 'same')).toBe(true)
  })

  it('handles empty input and refuses huge differences', () => {
    expect(diffLines('', '')).toEqual([])
    expect(() => diffLines('a\n'.repeat(3000), 'b\n'.repeat(3000))).toThrow('too large')
  })
})

describe('generatePassword', () => {
  it('uses the length and every selected set', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword({ length: 8, sets: ['lowercase', 'digits'], excludeAmbiguous: true })
      expect(password).toMatch(/^[a-z2-9]{8}$/)
      expect(password).toMatch(/[a-z]/)
      expect(password).toMatch(/[2-9]/)
      expect(password).not.toMatch(/[lo]/)
    }
  })

  it('rejects impossible options', () => {
    expect(() => generatePassword({ length: 8, sets: [], excludeAmbiguous: false })).toThrow()
    expect(() => generatePassword({ length: 1, sets: ['digits', 'symbols'], excludeAmbiguous: false })).toThrow()
  })

  it('estimates strength from the pool size', () => {
    expect(CHARACTER_SETS.digits).toHaveLength(10)
    expect(entropyBits({ length: 10, sets: ['digits'], excludeAmbiguous: false })).toBe(33)
  })
})

describe('cron', () => {
  const describeText = (e: string) => describeCron(parseCron(e))
  const runs = (e: string, from: string, count = 3) =>
    nextRuns(parseCron(e), new Date(from), count, true).map((d) => d.toISOString().slice(0, 16))

  it.each([
    ['* * * * *', 'Every minute'],
    ['*/15 * * * *', 'Every 15 minutes'],
    ['0 * * * *', 'At minute 0 of every hour'],
    ['0 9 * * 1-5', 'At 09:00, on Monday through Friday'],
    ['30 2 1 * *', 'At 02:30, on day 1 of the month'],
    ['0 0 1 jan sun', 'At 00:00, on day 1 of the month or on Sunday, in January'],
    ['@daily', 'At 00:00'],
  ])('describes %s', (expression, text) => {
    expect(describeText(expression)).toBe(text)
  })

  it('finds the next runs, strictly after the start', () => {
    expect(runs('0 9 * * 1-5', '2026-12-04T09:00:00Z', 2)).toEqual(['2026-12-07T09:00', '2026-12-08T09:00'])
  })

  it('treats two restricted day fields as either, and 7 as Sunday', () => {
    expect(runs('0 0 10 * 7', '2026-12-01T00:00:00Z')).toEqual(['2026-12-06T00:00', '2026-12-10T00:00', '2026-12-13T00:00'])
  })

  it('reaches leap days and gives up on impossible dates', () => {
    expect(runs('0 0 29 2 *', '2026-01-01T00:00:00Z', 1)).toEqual(['2028-02-29T00:00'])
    expect(runs('0 0 30 2 *', '2026-01-01T00:00:00Z')).toEqual([])
  })

  it.each(['* * * *', '60 * * * *', '*/0 * * * *', '5-1 * * * *', '* * * foo *', ', * * * *'])('rejects %s', (expression) => {
    expect(() => parseCron(expression)).toThrow()
  })
})

describe('improvements', () => {
  it('hashes bytes and compares with a checksum line', async () => {
    const hash = await computeHash(new TextEncoder().encode('abc'), 'SHA-256', 'hex')
    expect(hash).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(matchesHash(hash, `  ${hash.toUpperCase()}  file.iso\n`, 'hex')).toBe(true)
    expect(matchesHash(hash, 'abc', 'hex')).toBe(false)
  })

  it('decodes URL-safe Base64 without padding', () => {
    expect(decodeText('Pz8_Pg')).toBe('???>')
  })

  it('matches array items anywhere when order is ignored', () => {
    const nodes = deepDiff([{ a: 1, b: [1, 2] }, 'x', 'x'], ['x', { b: [2, 1], a: 1 }, 'y'], false, true)
    expect(nodes.filter((n) => n.type !== 'unchanged').map((n) => [n.type, n.key])).toEqual([['removed', '2'], ['added', '2']])
  })
})
