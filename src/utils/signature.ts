import { base64ToBytes, bytesToBase64, hexToBytes } from './base64'

export type SigAlgorithm = 'rsa' | 'ecdsa' | 'hmac'
export type SecretEncoding = 'text' | 'base64' | 'hex'

const CURVES = [
  { namedCurve: 'P-256', hash: 'SHA-256' },
  { namedCurve: 'P-384', hash: 'SHA-384' },
  { namedCurve: 'P-521', hash: 'SHA-512' },
]

function parsePEM(pem: string) {
  return base64ToBytes(pem.split('\n').filter((l) => !l.trim().startsWith('---')).join(''))
}

function secretBytes(secret: string, encoding: SecretEncoding) {
  if (encoding === 'base64') return base64ToBytes(secret)
  if (encoding === 'hex') return hexToBytes(secret)
  return new TextEncoder().encode(secret)
}

async function loadKey(key: string, algorithm: SigAlgorithm, usage: 'sign' | 'verify', encoding: SecretEncoding) {
  if (algorithm === 'hmac') {
    const imported = await crypto.subtle.importKey('raw', secretBytes(key, encoding), { name: 'HMAC', hash: 'SHA-256' }, false, [usage])
    return { key: imported, params: { name: 'HMAC' } }
  }
  const format = usage === 'sign' ? 'pkcs8' : 'spki'
  const der = parsePEM(key.trim())
  if (algorithm === 'rsa') {
    const imported = await crypto.subtle.importKey(format, der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, [usage])
    return { key: imported, params: { name: 'RSASSA-PKCS1-v1_5' } }
  }
  // The PEM names its own curve; WebCrypto rejects every other one.
  for (const { namedCurve, hash } of CURVES) {
    try {
      const imported = await crypto.subtle.importKey(format, der, { name: 'ECDSA', namedCurve }, false, [usage])
      return { key: imported, params: { name: 'ECDSA', hash } }
    } catch {
      // try the next curve
    }
  }
  throw new Error('Not a P-256, P-384 or P-521 ECDSA key')
}

export async function sign(message: string, key: string, algorithm: SigAlgorithm, encoding: SecretEncoding = 'text'): Promise<string> {
  const loaded = await loadKey(key, algorithm, 'sign', encoding)
  return bytesToBase64(await crypto.subtle.sign(loaded.params, loaded.key, new TextEncoder().encode(message)))
}

export async function verify(message: string, signature: string, key: string, algorithm: SigAlgorithm, encoding: SecretEncoding = 'text'): Promise<boolean> {
  const loaded = await loadKey(key, algorithm, 'verify', encoding)
  return crypto.subtle.verify(loaded.params, loaded.key, base64ToBytes(signature), new TextEncoder().encode(message))
}
