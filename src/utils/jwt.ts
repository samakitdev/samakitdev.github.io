import { base64ToBytes, hexToBytes } from './base64'
import type { SecretEncoding } from './signature'

export interface DecodedJwt {
  header: Record<string, unknown>
  payload: Record<string, unknown>
  /** The part the signature covers: header and payload as they appear in the token. */
  signingInput: string
  signature: string
}

function urlToBytes(part: string) {
  if (!/^[A-Za-z0-9_-]*$/.test(part)) throw new Error('not Base64URL')
  return base64ToBytes(part.replace(/-/g, '+').replace(/_/g, '/'))
}

function decodePart(part: string, name: string): Record<string, unknown> {
  let value: unknown
  try {
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(urlToBytes(part)))
  } catch {
    throw new Error(`The ${name} is not Base64URL-encoded JSON`)
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`The ${name} is not a JSON object`)
  }
  return value as Record<string, unknown>
}

/** Reads a token without checking its signature. Accepts a pasted "Bearer " prefix and line breaks. */
export function decodeJwt(token: string): DecodedJwt {
  const parts = token.replace(/^\s*Bearer\s+/i, '').replace(/\s+/g, '').split('.')
  if (parts.length === 5) throw new Error('This is an encrypted token (JWE), which cannot be decoded without its key')
  if (parts.length !== 3) throw new Error('A JWT has three parts separated by dots')
  const [header, payload, signature] = parts
  return {
    header: decodePart(header, 'header'),
    payload: decodePart(payload, 'payload'),
    signingInput: `${header}.${payload}`,
    signature,
  }
}

export interface TimeClaim {
  claim: 'iat' | 'nbf' | 'exp'
  label: string
  date: Date
}

const TIME_CLAIMS: [TimeClaim['claim'], string][] = [
  ['iat', 'Issued at'],
  ['nbf', 'Not valid before'],
  ['exp', 'Expires'],
]

export function timeClaims(payload: Record<string, unknown>): TimeClaim[] {
  return TIME_CLAIMS.flatMap(([claim, label]) => {
    const value = payload[claim]
    if (typeof value !== 'number') return []
    const date = new Date(value * 1000)
    return Number.isNaN(date.getTime()) ? [] : [{ claim, label, date }]
  })
}

/** Whether the time claims allow the token to be used at `now`; null if it has no exp or nbf. */
export function timeStatus(payload: Record<string, unknown>, now = Date.now()): 'expired' | 'not-yet-valid' | 'current' | null {
  const { exp, nbf } = payload
  if (typeof exp === 'number' && now >= exp * 1000) return 'expired'
  if (typeof nbf === 'number' && now < nbf * 1000) return 'not-yet-valid'
  return typeof exp === 'number' || typeof nbf === 'number' ? 'current' : null
}

const ALGORITHM = /^(HS|RS|PS|ES)(256|384|512)$/
const CURVES: Record<string, string> = { '256': 'P-256', '384': 'P-384', '512': 'P-521' }

export const isHmac = (alg: unknown) => typeof alg === 'string' && /^HS(256|384|512)$/.test(alg)

function parseJwk(text: string, kid: unknown): JsonWebKey {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('The key is not valid JSON')
  }
  const set = (value as { keys?: unknown }).keys
  if (!Array.isArray(set)) return value as JsonWebKey
  const match = set.length === 1 ? set[0] : set.find((k) => kid !== undefined && k?.kid === kid)
  if (!match) throw new Error("No key in the set matches the token's kid")
  return match as JsonWebKey
}

async function importPublicKey(text: string, kid: unknown, params: RsaHashedImportParams | EcKeyImportParams) {
  if (text.startsWith('{')) {
    // use, key_ops and alg only restrict a key; dropping them lets the token's algorithm decide.
    const jwk = parseJwk(text, kid)
    const { kty, n, e, crv, x, y } = jwk
    return crypto.subtle.importKey('jwk', { kty, n, e, crv, x, y }, params, false, ['verify'])
  }
  if (!text.includes('BEGIN PUBLIC KEY')) throw new Error('Paste a public key: PEM (BEGIN PUBLIC KEY), JWK or JWKS')
  const der = base64ToBytes(text.split('\n').filter((l) => !l.trim().startsWith('---')).join(''))
  return crypto.subtle.importKey('spki', der, params, false, ['verify'])
}

/** True if the signature matches. Throws if the algorithm or key cannot be used. */
export async function verifyJwt(jwt: DecodedJwt, key: string, encoding: SecretEncoding = 'text'): Promise<boolean> {
  const alg = String(jwt.header.alg)
  if (alg.toLowerCase() === 'none') throw new Error('This token is unsigned (alg "none"). Do not trust it')
  const match = ALGORITHM.exec(alg)
  if (!match) throw new Error(`Verifying ${alg} is not supported`)
  const [, family, bits] = match
  const hash = `SHA-${bits}`
  const data = new TextEncoder().encode(jwt.signingInput)
  let signature: Uint8Array<ArrayBuffer>
  try {
    signature = urlToBytes(jwt.signature)
  } catch {
    throw new Error('The signature is not Base64URL')
  }
  const text = key.trim()

  try {
    if (family === 'HS') {
      // A public key used as an HMAC secret would let anyone who has it forge tokens.
      if (encoding === 'text' && (text.startsWith('-----BEGIN') || text.startsWith('{'))) {
        throw new Error(`${alg} needs a shared secret, not a public key or JWK`)
      }
      // A text secret keeps its spaces; only the newline a paste tends to add is dropped.
      const secret =
        encoding === 'hex' ? hexToBytes(text)
        : encoding === 'base64' ? base64ToBytes(text.replace(/-/g, '+').replace(/_/g, '/'))
        : new TextEncoder().encode(key.replace(/[\r\n]+$/, ''))
      const imported = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash }, false, ['verify'])
      return await crypto.subtle.verify('HMAC', imported, signature, data)
    }

    if (family === 'ES') {
      const imported = await importPublicKey(text, jwt.header.kid, { name: 'ECDSA', namedCurve: CURVES[bits] })
      return await crypto.subtle.verify({ name: 'ECDSA', hash }, imported, signature, data)
    }

    const name = family === 'PS' ? 'RSA-PSS' : 'RSASSA-PKCS1-v1_5'
    const imported = await importPublicKey(text, jwt.header.kid, { name, hash })
    return await crypto.subtle.verify({ name, saltLength: Number(bits) / 8 }, imported, signature, data)
  } catch (e) {
    // WebCrypto reports a wrong key with a DOMException that often has no useful message.
    if (e instanceof DOMException) throw new Error(`This key cannot be used to verify ${alg}`, { cause: e })
    throw e
  }
}
