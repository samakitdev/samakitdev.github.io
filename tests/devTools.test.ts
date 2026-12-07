import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { convertCases } from '@/utils/caseConvert'
import { decodeCertificates } from '@/utils/certificate'
import { parseOctal, parseSymbolic, toOctal, toSymbolic } from '@/utils/chmod'
import { describeCidr } from '@/utils/cidr'
import { parseColor, toHex, toHsl, toRgb } from '@/utils/color'
import { parseCurl, toFetch, tokenize, toPython } from '@/utils/curl'
import { decodeEntities, encodeEntities } from '@/utils/htmlEntities'
import { validateJson } from '@/utils/jsonSchema'
import { jsonToTypeScript } from '@/utils/jsonToTs'
import { parseInBase } from '@/utils/numberBase'
import { formatSql } from '@/utils/sql'
import { changedPaths, deepDiff, parseIgnorePaths } from '@/utils/differ'
import { jsonLineNumbers, searchKeys, textStats } from '@/utils/json'
import { formatXml, minifyXml } from '@/utils/xml'

describe('HTML entities', () => {
  it('encodes and decodes', () => {
    expect(encodeEntities('<a href="x">é & 👋</a>', 'special')).toBe('&lt;a href=&quot;x&quot;&gt;é &amp; 👋&lt;/a&gt;')
    const all = encodeEntities('é © 👋', 'nonAscii')
    // eslint-disable-next-line no-control-regex
    expect(all).toMatch(/^[\x00-\x7f]+$/)
    expect(decodeEntities(all)).toBe('é © 👋')
    expect(decodeEntities('&nbsp;&hellip;&#x41;&#66;')).toBe(' …AB')
  })
})

describe('number bases', () => {
  it('converts large and negative numbers exactly', () => {
    expect(parseInBase('0xFFFF_FFFF_FFFF_FFFF', 16).toString()).toBe('18446744073709551615')
    expect(parseInBase('-1010', 2)).toBe(-10n)
    expect(parseInBase('zz', 36)).toBe(1295n)
  })
  it('rejects digits outside the base', () => {
    expect(() => parseInBase('12', 2)).toThrow('base 2')
    expect(() => parseInBase('', 10)).toThrow()
  })
})

describe('colours', () => {
  it('converts between hex, RGB and HSL', () => {
    const blue = parseColor('#3b82f6')
    expect(toRgb(blue)).toBe('rgb(59, 130, 246)')
    expect(toHsl(blue)).toBe('hsl(217, 91%, 60%)')
    expect(toHex(parseColor('hsl(0, 100%, 50%)'))).toBe('#ff0000')
    expect(toHex(parseColor('rgb(0 128 0 / 50%)'))).toBe('#00800080')
    expect(toRgb(parseColor('#abc'))).toBe('rgb(170, 187, 204)')
  })
  it('rejects other text', () => {
    expect(() => parseColor('blue-ish')).toThrow()
    expect(() => parseColor('#12345')).toThrow()
  })
})

describe('case conversion', () => {
  const of = (text: string) => Object.fromEntries(convertCases(text).map((c) => [c.label, c.value]))
  it('splits camel case, acronyms and separators', () => {
    expect(of('parseHTTPResponse_v2 now')['kebab-case']).toBe('parse-http-response-v2-now')
    expect(of('user id')['camelCase']).toBe('userId')
    expect(of("don't stop")['CONSTANT_CASE']).toBe('DONT_STOP')
  })
  it('keeps one result per line', () => {
    expect(of('first name\nlast name')['PascalCase']).toBe('FirstName\nLastName')
  })
})

describe('chmod', () => {
  it('converts both ways, including special bits', () => {
    expect(toSymbolic(0o755)).toBe('rwxr-xr-x')
    expect(toSymbolic(0o4644)).toBe('rwSr--r--')
    expect(toSymbolic(0o1777)).toBe('rwxrwxrwt')
    expect(parseSymbolic('-rw-r-----')).toBe(0o640)
    for (let mode = 0; mode <= 0o7777; mode++) expect(parseSymbolic(toSymbolic(mode))).toBe(mode)
    expect(toOctal(parseOctal('0044'))).toBe('044')
    expect(() => parseOctal('800')).toThrow()
  })
})

describe('CIDR', () => {
  const of = (text: string) => Object.fromEntries(describeCidr(text).map((r) => [r.label, r.value]))
  it('describes an IPv4 subnet', () => {
    expect(of('192.168.1.130/26')).toMatchObject({
      Network: '192.168.1.128/26', 'Subnet mask': '255.255.255.192', Broadcast: '192.168.1.191',
      'First host': '192.168.1.129', 'Last host': '192.168.1.190', 'Usable hosts': '62', Type: 'Private',
    })
    expect(of('8.8.8.8 255.255.255.0').Network).toBe('8.8.8.0/24')
    expect(of('10.0.0.0/31')['Usable hosts']).toBe('2')
    expect(of('0.0.0.0/0').Addresses).toBe('4,294,967,296')
  })
  it('describes an IPv6 subnet', () => {
    expect(of('2001:db8::1/64')).toMatchObject({
      Network: '2001:db8::/64', 'Last address': '2001:db8::ffff:ffff:ffff:ffff', Type: 'Documentation',
    })
    expect(of('::ffff:192.0.2.1').Network).toBe('::ffff:c000:201/128')
  })
  it('rejects bad input', () => {
    for (const bad of ['10.0.0.256', '10.0.0.1/33', '010.0.0.1', '1.2.3.4 255.0.255.0', '1:2:3', '1::2::3', '']) {
      expect(() => describeCidr(bad), bad).toThrow()
    }
  })
})

describe('JSON to TypeScript', () => {
  it('merges array items and marks missing keys optional', () => {
    const out = jsonToTypeScript('{"users":[{"id":1,"nick":null},{"id":"2","tags":["a"]}],"my-key":true}')
    expect(out).toContain('export interface Root {\n  users: User[]\n  "my-key": boolean\n}')
    expect(out).toContain('export interface User {\n  id: number | string\n  nick?: null\n  tags?: string[]\n}')
    expect(out.indexOf('Root')).toBeLessThan(out.indexOf('interface User'))
  })
  it('handles other roots, empty arrays and repeated names', () => {
    expect(jsonToTypeScript('[1,null]')).toBe('export type Root = (number | null)[]\n')
    expect(jsonToTypeScript('[{"a":1}]')).toContain('export type Root = RootItem[]')
    expect(jsonToTypeScript('{"a":[]}')).toContain('a: unknown[]')
    const out = jsonToTypeScript('{"x":{"item":{"a":1}},"y":{"item":{"b":1}},"date":{"c":1}}')
    expect(out).toContain('interface Item2')
    expect(out).toContain('interface Date2')
  })
})

describe('certificates', () => {
  const rsa = readFileSync('tests/fixtures/rsa-cert.pem', 'utf8')
  const ec = readFileSync('tests/fixtures/ec-cert.pem', 'utf8')
  const of = (pem: string) => Object.fromEntries(decodeCertificates(pem)[0].rows.map((r) => [r.label, r.value]))

  // The expected values are what `openssl x509 -text` prints for these files.
  it('reads an RSA certificate', () => {
    expect(of(rsa)).toMatchObject({
      Subject: 'C=IN, O=Example Org, CN=example.test',
      'Serial number': '25:D4:39:97:FB:9C:B6:1B:99:02:D3:86:72:75:42:84:5D:55:B0:99',
      'Public key': 'RSA 2048 bits',
      'Signature algorithm': 'SHA-256 with RSA',
      'Certificate authority': 'Yes',
      'Key usage': 'Digital signature, Key encipherment',
      'Extended key usage': 'TLS server, TLS client',
    })
    const [cert] = decodeCertificates(rsa)
    expect(cert.alternativeNames).toEqual(['example.test', 'www.example.test', 'IP:10.0.0.1', 'IP:2001:db8::1', 'email:a@example.test'])
    expect(cert.notAfter.toISOString()).toBe('2027-12-07T08:38:21.000Z')
  })
  it('reads an EC certificate with a date after 2049, and a chain', () => {
    expect(of(ec)['Public key']).toBe('ECDSA P-384')
    expect(decodeCertificates(ec)[0].notAfter.toISOString()).toBe('2081-09-09T08:38:21.000Z')
    expect(decodeCertificates(rsa + ec)).toHaveLength(2)
    const bare = ec.replace(/-----[^-]+-----/g, '')
    expect(decodeCertificates(bare)).toHaveLength(1)
    expect(decodeCertificates(decodeCertificates(ec)[0].der)).toHaveLength(1)
  })
  it('explains what is wrong', () => {
    expect(() => decodeCertificates('-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----')).toThrow('private key')
    expect(() => decodeCertificates('MAMCAQE=')).toThrow('X.509')
    expect(() => decodeCertificates('%%%')).toThrow('Base64')
    expect(() => decodeCertificates(rsa.slice(0, 600) + '\n-----END CERTIFICATE-----')).toThrow()
  })
})

describe('cURL', () => {
  it('splits like a shell', () => {
    expect(tokenize(`curl 'a b' "c \\"d\\" $e" f\\ g \\\n h $'i\\nj' ''`)).toEqual(['curl', 'a b', 'c "d" $e', 'f g', 'h', 'i\nj', ''])
    expect(() => tokenize("curl 'a")).toThrow('quote')
  })
  it('reads methods, headers, data and flags', () => {
    const r = parseCurl(`curl -sSLXPUT https://api.test/x -H 'Accept: */*' -d a=1 -d b=2 -u me:pa:ss -k`)
    expect(r).toMatchObject({ method: 'PUT', body: 'a=1&b=2', insecure: true, followRedirects: true, user: { name: 'me', password: 'pa:ss' }, warnings: [] })
    expect(r.headers).toContainEqual(['Content-Type', 'application/x-www-form-urlencoded'])
    expect(parseCurl('curl -G x.test -d q=1').url).toBe('http://x.test?q=1')
    expect(parseCurl('curl -I x.test').method).toBe('HEAD')
    expect(parseCurl('curl -o out.txt x.test').warnings).toEqual(['The option --output was left out.'])
    expect(() => parseCurl('wget x')).toThrow('curl')
  })
  it('writes fetch and Python', () => {
    const r = parseCurl(`curl https://api.test --json '{"a":"é"}'`)
    expect(toFetch(r)).toContain('method: "POST"')
    expect(toFetch(r)).toContain('"Content-Type": "application/json"')
    expect(toPython(r)).toContain('requests.post(')
    expect(toPython(r)).toContain('.encode()')
    expect(toFetch(parseCurl('curl https://a.test'))).toBe('const response = await fetch("https://a.test")\n')
    expect(toPython(parseCurl('curl https://a.test'))).toContain('requests.get("https://a.test")')
    const form = parseCurl('curl -F name=x -F file=@/tmp/a.png https://a.test')
    expect(toFetch(form)).toContain('form.append("name", "x")')
    expect(toPython(form)).toContain('("file", open("/tmp/a.png", "rb"))')
  })
})

describe('SQL', () => {
  it('formats and changes keyword case', () => {
    expect(formatSql('select a from t where b=1', 'sql', 'upper', 2)).toBe('SELECT\n  a\nFROM\n  t\nWHERE\n  b = 1')
  })
})

describe('JSON Schema', () => {
  const schema = JSON.stringify({ type: 'object', required: ['id'], properties: { id: { type: 'integer' }, tags: { type: 'array', items: { type: 'string' } } } })
  it('passes a matching document', () => {
    expect(validateJson('{"id":1}', schema)).toMatchObject({ valid: true, errors: [], draft: '2020-12' })
  })
  it('lists the specific errors with their paths', () => {
    const result = validateJson('{"id":"x","tags":[1]}', schema)
    expect(result.valid).toBe(false)
    expect(result.errors.map((e) => e.path)).toEqual(['/id', '/tags/0'])
  })
  it('reads the draft and reports bad input', () => {
    expect(validateJson('1', '{"$schema":"http://json-schema.org/draft-07/schema#"}').draft).toBe('7')
    expect(validateJson('"no"', '{"format":"email"}').valid).toBe(false)
    expect(() => validateJson('{', '{}')).toThrow('document')
    expect(() => validateJson('1', '[]')).toThrow('schema')
    expect(() => validateJson('1', '{"$ref":"https://example.com/s.json"}')).toThrow()
  })
})

describe('XML', () => {
  const xml = '<?xml version="1.0"?><a x="1>0"><b>hi</b><!-- c --><d/><e>  </e><p>mixed <i>text</i></p></a>'
  it('indents without changing text', () => {
    expect(formatXml(xml)).toBe('<?xml version="1.0"?>\n<a x="1>0">\n  <b>hi</b>\n  <!-- c -->\n  <d/>\n  <e>  </e>\n  <p>mixed <i>text</i></p>\n</a>')
    expect(minifyXml(formatXml(xml))).toBe(xml)
  })
  it('reports broken structure', () => {
    expect(() => formatXml('<a><b></a>')).toThrow('does not match')
    expect(() => formatXml('<a>')).toThrow('not closed')
    expect(() => formatXml('<a/><b/>')).toThrow('one root')
    expect(() => formatXml('<a>1 < 2</a>')).toThrow('&lt;')
  })
})

describe('JSON comparator additions', () => {
  const doc = { meta: { time: 1, v: 1 }, items: [{ id: 1, n: 'a' }], tags: [] }

  it('ignores listed paths, with * for any one key', () => {
    const next = { meta: { time: 2, v: 1 }, items: [{ id: 9, n: 'a' }], tags: [] }
    const ignore = parseIgnorePaths('meta.time, items.*.id')
    expect(changedPaths(deepDiff(doc, next, false, false, ignore))).toEqual([])
    expect(changedPaths(deepDiff(doc, next))).toEqual(['meta.time', 'items.0.id'])
    expect(changedPaths(deepDiff(doc, next, false, true, ignore))).toEqual([])
  })
  it('lists changed and added paths but not removed ones', () => {
    expect(changedPaths(deepDiff({ a: 1, b: 2 }, { a: 3, c: 4 }))).toEqual(['a', 'c'])
  })
  it('numbers lines as the pretty-printed document does', () => {
    const lines = jsonLineNumbers(doc)
    const printed = JSON.stringify(doc, null, 2).split('\n')
    expect(printed[lines.get('meta.v')! - 1].trim()).toBe('"v": 1')
    expect(printed[lines.get('items.0.n')! - 1].trim()).toBe('"n": "a"')
    expect(printed[lines.get('tags')! - 1].trim()).toBe('"tags": []')
  })
  it('finds keys and the way to them', () => {
    const { keys, parents } = searchKeys(doc, 'ID')
    expect([...keys]).toEqual(['items.0.id'])
    expect([...parents].sort()).toEqual(['', 'items', 'items.0'])
    expect(searchKeys(doc, ' ').keys.size).toBe(0)
  })
  it('counts characters, lines and bytes', () => {
    expect(textStats('é\nb')).toBe('3 characters · 2 lines · 4 B')
  })
})
