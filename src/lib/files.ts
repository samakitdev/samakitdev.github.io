import type { ChangeEvent } from 'react'

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadText(text: string, name: string, type = 'text/plain') {
  downloadBlob(new Blob([text], { type }), name)
}

/** Returns the chosen file and resets the input, so the same file can be picked again. */
export function takeFile(e: ChangeEvent<HTMLInputElement>): File | undefined {
  const file = e.target.files?.[0]
  e.target.value = ''
  return file
}
