export function bytesToBase64(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64.trim())
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function bytesToHex(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.replace(/\s+/g, '')
  if (clean.length % 2 !== 0 || /[^0-9a-f]/i.test(clean)) throw new Error('Invalid hex value')
  const bytes = new Uint8Array(clean.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

export function encodeText(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text))
}

/** Accepts standard and URL-safe Base64, with or without padding. */
export function decodeText(b64: string): string {
  let bytes: Uint8Array
  try {
    bytes = base64ToBytes(b64.replace(/-/g, '+').replace(/_/g, '/'))
  } catch {
    throw new Error('Invalid Base64 input')
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('Decoded data is binary, not UTF-8 text')
  }
}

const IMAGE_SIGNATURES: [prefix: string, mime: string][] = [
  ['iVBORw0KGgo', 'image/png'],
  ['/9j/', 'image/jpeg'],
  ['R0lGOD', 'image/gif'],
  ['UklGR', 'image/webp'],
  ['Qk', 'image/bmp'],
  ['PHN2Zy', 'image/svg+xml'],
  ['PD94bW', 'image/svg+xml'],
]

/** Accepts a data URL or bare Base64 and returns an image data URL, or null if it is not an image. */
export function toImageDataUrl(input: string): string | null {
  const text = input.trim()
  if (text.startsWith('data:')) return text.startsWith('data:image/') ? text : null
  const compact = text.replace(/\s+/g, '')
  const match = IMAGE_SIGNATURES.find(([prefix]) => compact.startsWith(prefix))
  return match ? `data:${match[1]};base64,${compact}` : null
}
