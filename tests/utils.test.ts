import { describe, expect, it } from 'vitest'
import { decodeText, encodeText, toImageDataUrl } from '@/utils/base64'
import { csvToJson, jsonToCsv } from '@/utils/csv'
import { deepDiff } from '@/utils/differ'
import { parseJson, queryPath } from '@/utils/json'
import { parseQuery } from '@/utils/query'
import { sign, verify } from '@/utils/signature'
import { parseToDate } from '@/utils/timestamp'
import { uuidV4, uuidV7 } from '@/utils/uuid'
import { jsonToYaml, yamlToJson } from '@/utils/yaml'
import { filterPersisted, MAX_SAVED_CHARS } from '@/lib/persistFilter'

describe('uuid', () => {
  it('sets version and variant bits', () => {
    expect(uuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(uuidV7()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
  it('puts the full 48-bit timestamp first in v7', () => {
    const now = 0x0123456789ab
    expect(uuidV7(now).replace(/-/g, '').slice(0, 12)).toBe('0123456789ab')
  })
})

describe('deepDiff', () => {
  it.each([[1, 2], ['a', 'b'], [['x'], { 0: 'x' }], [null, 0], [{}, []]])('reports %j vs %j as changed', (a, b) => {
    expect(deepDiff(a, b)).toMatchObject([{ type: 'changed' }])
  })
  it.each([[0, 0], [null, null], [{ a: [1] }, { a: [1] }]])('finds no change between %j and %j', (a, b) => {
    expect(deepDiff(a, b).every((n) => n.type === 'unchanged')).toBe(true)
  })
  it('marks added and removed keys', () => {
    expect(deepDiff({ a: 1 }, { b: 1 }).map((n) => n.type)).toEqual(['removed', 'added'])
  })
  it('can ignore case, including at the root', () => {
    expect(deepDiff('ABC', 'abc', true)).toEqual([])
  })
})

describe('parseJson', () => {
  it.each(['0', 'false', 'null', '""'])('accepts %s', (text) => {
    expect(parseJson(text)).toMatchObject({ error: null, value: JSON.parse(text) })
  })
  it('reports invalid text', () => {
    expect(parseJson('{').error).not.toBeNull()
    expect(parseJson('{').value).toBeUndefined()
  })
  it('queries only own properties', () => {
    expect(queryPath({ a: [{ b: 2 }] }, 'a[0].b')).toBe(2)
    expect(queryPath({}, 'constructor')).toBeUndefined()
  })
})

describe('csv', () => {
  it('keeps values as strings by default', () => {
    expect(csvToJson('zip,big\n007,12345678901234567890')).toEqual([{ zip: '007', big: '12345678901234567890' }])
  })
  it('detects only values that convert exactly', () => {
    expect(csvToJson('a,b,c,d,e,f\n42,007,0x10,12345678901234567890,-1.5,true', { detectTypes: true }))
      .toEqual([{ a: 42, b: '007', c: '0x10', d: '12345678901234567890', e: -1.5, f: true }])
  })
  it('round-trips line breaks, quotes, commas, padding and empty cells', () => {
    const rows = [{ a: 'line1\nline2', b: 'say "hi", ok', c: ' padded ' }, { a: '', b: 'x\r\ny', c: '' }]
    expect(csvToJson(jsonToCsv(rows))).toEqual(rows)
    expect(csvToJson(jsonToCsv([{ only: '' }]))).toEqual([{ only: '' }])
  })
  it('handles CRLF, a BOM and duplicate headers', () => {
    expect(csvToJson('\uFEFFa,a\r\n1,2\r\n')).toEqual([{ a: '1', a_2: '2' }])
  })
  it('rejects an unterminated quote', () => {
    expect(() => csvToJson('a\n"x')).toThrow('Unterminated')
  })
})

describe('base64', () => {
  it('round-trips any Unicode text as UTF-8', () => {
    expect(encodeText('é')).toBe('w6k=')
    expect(decodeText(encodeText('héllo ✓ 😀'))).toBe('héllo ✓ 😀')
  })
  it('explains why decoding failed', () => {
    expect(() => decodeText('!!!')).toThrow('Invalid Base64')
    expect(() => decodeText('/w==')).toThrow('binary')
  })
  it('recognises bare Base64 images', () => {
    expect(toImageDataUrl('/9j/4AAQ')).toBe('data:image/jpeg;base64,/9j/4AAQ')
    expect(toImageDataUrl('aGVsbG8=')).toBeNull()
  })
})

describe('signature', () => {
  it('uses a text HMAC secret as typed', async () => {
    // RFC 4231 test case 2
    const mac = await sign('what do ya want for nothing?', 'Jefe', 'hmac')
    expect(Buffer.from(mac, 'base64').toString('hex'))
      .toBe('5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843')
    expect(await sign('what do ya want for nothing?', '4a656665', 'hmac', 'hex')).toBe(mac)
  })
  it.each(['P-256', 'P-384', 'P-521'])('signs and verifies with %s', async (namedCurve) => {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve }, true, ['sign', 'verify'])
    const pem = async (format: 'pkcs8' | 'spki', key: CryptoKey) =>
      `-----BEGIN KEY-----\n${Buffer.from(await crypto.subtle.exportKey(format, key)).toString('base64')}\n-----END KEY-----`
    const signature = await sign('hello', await pem('pkcs8', pair.privateKey), 'ecdsa')
    expect(await verify('hello', signature, await pem('spki', pair.publicKey), 'ecdsa')).toBe(true)
  })
})

describe('parseQuery', () => {
  it('ignores the part of a URL before the query', () => {
    expect(parseQuery('https://x.com/p?a=1&a=2&b=c+d#frag')).toEqual([['a', ['1', '2']], ['b', ['c d']]])
    expect(parseQuery('https://x.com/a=b')).toEqual([])
  })
  it('accepts a bare query string and awkward keys', () => {
    expect(parseQuery('constructor=1')).toEqual([['constructor', ['1']]])
  })
})

describe('parseToDate', () => {
  it('reads a four-digit number as a year', () => {
    expect(parseToDate('2026')?.toISOString()).toBe('2026-01-01T00:00:00.000Z')
  })
  it('tells seconds from milliseconds by size', () => {
    expect(parseToDate('999999999')?.getTime()).toBe(999999999000)
    expect(parseToDate('1700000000000')?.getTime()).toBe(1700000000000)
  })
  it('rejects nonsense', () => {
    expect(parseToDate('not a date')).toBeNull()
  })
})

describe('yaml', () => {
  it('expands merge keys', () => {
    expect(JSON.parse(yamlToJson('a: &x {k: 1}\nb:\n  <<: *x'))).toEqual({ a: { k: 1 }, b: { k: 1 } })
  })
  it('converts JSON to YAML', () => {
    expect(jsonToYaml('{"a":1}')).toBe('a: 1\n')
  })
})

describe('filterPersisted', () => {
  const state = (text: string, rememberInputs = true) =>
    JSON.stringify({ parserInput: JSON.stringify({ text }), prefs: JSON.stringify({ rememberInputs }) })
  const saved = (serialized: string) => JSON.parse(JSON.parse(filterPersisted(serialized)).parserInput).text

  it('keeps normal inputs', () => expect(saved(state('abc'))).toBe('abc'))
  it('drops oversized inputs', () => expect(saved(state('x'.repeat(MAX_SAVED_CHARS + 1)))).toBe(''))
  it('drops all inputs when saving is off', () => expect(saved(state('secret', false))).toBe(''))
})
