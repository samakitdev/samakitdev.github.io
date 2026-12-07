import { formatIPv6, type Row } from './cidr'

/** One DER element: its tag, its content, and the elements inside it if it is a container. */
interface Der {
  tag: number
  bytes: Uint8Array
  children: Der[]
}

function readAll(data: Uint8Array, depth = 0): Der[] {
  if (depth > 20) throw new Error('This certificate is nested too deeply.')
  const nodes: Der[] = []
  let at = 0
  while (at < data.length) {
    const tag = data[at++]
    let length = data[at++]
    if (length === undefined || length === 0x80) throw new Error('This is not a valid DER certificate.')
    if (length > 0x80) {
      let size = length & 0x7f
      length = 0
      while (size--) length = length * 256 + data[at++]
    }
    if (!(at + length <= data.length)) throw new Error('The certificate is cut off.')
    const bytes = data.subarray(at, at + length)
    nodes.push({ tag, bytes, children: tag & 0x20 ? readAll(bytes, depth + 1) : [] })
    at += length
  }
  return nodes
}

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':')

function oid(bytes: Uint8Array): string {
  const values: number[] = []
  let value = 0
  for (const byte of bytes) {
    value = value * 128 + (byte & 0x7f)
    if (!(byte & 0x80)) {
      values.push(value)
      value = 0
    }
  }
  const first = Math.min(2, Math.floor(values[0] / 40))
  return [first, values[0] - first * 40, ...values.slice(1)].join('.')
}

const NAMES: Record<string, string> = {
  '2.5.4.3': 'CN', '2.5.4.5': 'serialNumber', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST',
  '2.5.4.9': 'street', '2.5.4.10': 'O', '2.5.4.11': 'OU', '1.2.840.113549.1.9.1': 'emailAddress',
  '0.9.2342.19200300.100.1.25': 'DC',
  '1.2.840.113549.1.1.5': 'SHA-1 with RSA', '1.2.840.113549.1.1.11': 'SHA-256 with RSA',
  '1.2.840.113549.1.1.12': 'SHA-384 with RSA', '1.2.840.113549.1.1.13': 'SHA-512 with RSA',
  '1.2.840.113549.1.1.10': 'RSA-PSS', '1.2.840.10045.4.3.2': 'ECDSA with SHA-256',
  '1.2.840.10045.4.3.3': 'ECDSA with SHA-384', '1.2.840.10045.4.3.4': 'ECDSA with SHA-512',
  '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448',
  '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521', '1.3.132.0.10': 'secp256k1',
  '1.3.6.1.5.5.7.3.1': 'TLS server', '1.3.6.1.5.5.7.3.2': 'TLS client', '1.3.6.1.5.5.7.3.3': 'Code signing',
  '1.3.6.1.5.5.7.3.4': 'Email protection', '1.3.6.1.5.5.7.3.8': 'Time stamping', '1.3.6.1.5.5.7.3.9': 'OCSP signing',
}
const named = (id: string) => NAMES[id] ?? id

function text({ tag, bytes }: Der): string {
  if (tag === 0x1e) return new TextDecoder('utf-16be').decode(bytes)
  if (tag === 0x14) return String.fromCharCode(...bytes)
  return new TextDecoder().decode(bytes)
}

function distinguishedName(node: Der): string {
  return node.children
    .flatMap((set) => set.children)
    .map(({ children: [type, value] }) => `${named(oid(type.bytes))}=${text(value)}`)
    .join(', ')
}

function time({ tag, bytes }: Der): Date {
  let value = String.fromCharCode(...bytes)
  // UTCTime has a two-digit year: 50 to 99 are in the 1900s.
  if (tag === 0x17) value = (Number(value.slice(0, 2)) < 50 ? '20' : '19') + value
  const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)Z$/.exec(value)
  if (!m) throw new Error('The certificate has a date that cannot be read.')
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]))
}

function publicKey(spki: Der): string {
  const [algorithm, key] = spki.children
  const id = oid(algorithm.children[0].bytes)
  if (id === '1.2.840.113549.1.1.1') {
    // The key is a bit string; its first byte counts unused bits.
    const modulus = readAll(key.bytes.subarray(1))[0].children[0].bytes
    const start = modulus.findIndex((b) => b !== 0)
    return `RSA ${(modulus.length - start - 1) * 8 + modulus[start].toString(2).length} bits`
  }
  if (id === '1.2.840.10045.2.1') return `ECDSA ${named(oid(algorithm.children[1].bytes))}`
  return named(id)
}

function alternativeName({ tag, bytes, children }: Der): string {
  if (tag === 0x81) return `email:${text({ tag: 0, bytes, children })}`
  if (tag === 0x82) return text({ tag: 0, bytes, children })
  if (tag === 0x86) return `URI:${text({ tag: 0, bytes, children })}`
  if (tag === 0x87) {
    if (bytes.length === 4) return `IP:${bytes.join('.')}`
    return `IP:${formatIPv6(bytes.reduce((n, b) => (n << 8n) | BigInt(b), 0n))}`
  }
  if (tag === 0xa4) return distinguishedName(children[0])
  return 'other name'
}

const KEY_USAGES = [
  'Digital signature', 'Non-repudiation', 'Key encipherment', 'Data encipherment', 'Key agreement',
  'Certificate signing', 'CRL signing', 'Encipher only', 'Decipher only',
]

export interface Certificate {
  rows: Row[]
  alternativeNames: string[]
  notBefore: Date
  notAfter: Date
  der: Uint8Array<ArrayBuffer>
}

function decodeOne(der: Uint8Array<ArrayBuffer>): Certificate {
  const [certificate] = readAll(der)
  const [tbs, signature] = certificate?.children ?? []
  const fields = [...(tbs?.children ?? [])]
  const version = fields[0]?.tag === 0xa0 ? fields.shift()!.children[0].bytes[0] + 1 : 1
  const [serial, , issuer, validity, subject, spki, ...rest] = fields

  const [notBefore, notAfter] = validity.children.map(time)
  const rows: Row[] = [
    { label: 'Subject', value: distinguishedName(subject) },
    { label: 'Issuer', value: distinguishedName(issuer) },
    { label: 'Serial number', value: hex(serial.bytes) },
    { label: 'Version', value: String(version) },
    { label: 'Public key', value: publicKey(spki) },
    { label: 'Signature algorithm', value: named(oid(signature.children[0].bytes)) },
  ]
  let alternativeNames: string[] = []

  for (const extension of rest.find((f) => f.tag === 0xa3)?.children[0].children ?? []) {
    const id = oid(extension.children[0].bytes)
    const content = extension.children[extension.children.length - 1].bytes
    if (id === '2.5.29.17') alternativeNames = readAll(content)[0].children.map(alternativeName)
    if (id === '2.5.29.19') {
      const isCa = readAll(content)[0].children.some((c) => c.tag === 0x01 && c.bytes[0] !== 0)
      rows.push({ label: 'Certificate authority', value: isCa ? 'Yes' : 'No' })
    }
    if (id === '2.5.29.15') {
      const [, ...bits] = readAll(content)[0].bytes
      const usages = KEY_USAGES.filter((_, i) => bits[i >> 3] & (0x80 >> (i % 8)))
      rows.push({ label: 'Key usage', value: usages.join(', ') })
    }
    if (id === '2.5.29.37') {
      const purposes = readAll(content)[0].children.map((c) => named(oid(c.bytes)))
      rows.push({ label: 'Extended key usage', value: purposes.join(', ') })
    }
  }
  return { rows, alternativeNames, notBefore, notAfter, der }
}

function fromBase64(body: string): Uint8Array<ArrayBuffer> {
  try {
    return Uint8Array.from(atob(body.replace(/\s/g, '')), (c) => c.charCodeAt(0))
  } catch {
    throw new Error('The certificate is not valid Base64.')
  }
}

function decodeSafely(der: Uint8Array<ArrayBuffer>): Certificate {
  try {
    return decodeOne(der)
  } catch (e) {
    // A missing element surfaces as a TypeError, which means nothing to the reader.
    if (e instanceof TypeError || e instanceof RangeError) throw new Error('This does not look like an X.509 certificate.', { cause: e })
    throw e
  }
}

/** Takes PEM text (one certificate or a chain), bare Base64, or the bytes of a DER file. */
export function decodeCertificates(input: string | Uint8Array<ArrayBuffer>): Certificate[] {
  if (typeof input !== 'string') {
    if (input[0] === 0x30) return [decodeSafely(input)]
    input = new TextDecoder().decode(input)
  }
  const blocks = [...input.matchAll(/-----BEGIN (?:X509 |TRUSTED )?CERTIFICATE-----([\s\S]*?)-----END/g)]
  if (blocks.length) return blocks.map((b) => decodeSafely(fromBase64(b[1])))
  const other = /-----BEGIN ([A-Z0-9 ]+)-----/.exec(input)?.[1]
  if (other) throw new Error(`This is a ${other.toLowerCase()}, not a certificate.`)
  return [decodeSafely(fromBase64(input))]
}
