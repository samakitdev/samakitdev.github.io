import { bytesToBase64, bytesToHex } from './base64'

export type HashAlg = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
export type OutputFormat = 'hex' | 'base64'

export async function computeHash(data: BufferSource, algo: HashAlg, format: OutputFormat): Promise<string> {
  const hash = await crypto.subtle.digest(algo, data)
  return format === 'hex' ? bytesToHex(hash) : bytesToBase64(hash)
}

/** Compares a hash with a published one, which may be a checksum line: "<hash>  <file name>". */
export function matchesHash(actual: string, expected: string, format: OutputFormat): boolean {
  const first = expected.trim().split(/\s+/)[0]
  // Hex ignores case; Base64 does not.
  return format === 'hex' ? first.toLowerCase() === actual : first === actual
}
