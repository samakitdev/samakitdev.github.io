import { zipSync } from 'fflate'

export interface NamedFile {
  name: string
  bytes: Uint8Array
}

/** PDFs and images are already compressed, so they are only stored. */
export function zipFiles(files: NamedFile[]): Uint8Array {
  return zipSync(Object.fromEntries(files.map((f) => [f.name, f.bytes])), { level: 0 })
}

export const baseName = (name: string) => name.replace(/\.[^.]*$/, '') || name
