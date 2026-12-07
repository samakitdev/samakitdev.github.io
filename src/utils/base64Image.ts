import { toImageDataUrl } from './base64'

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/svg+xml': 'svg',
}

export const extensionFor = (mime: string) => EXTENSIONS[mime] ?? 'img'

export interface DecodedImage {
  dataUrl: string
  mime: string
  bytes: number
}

/**
 * Reads pasted Base64 in the forms it is usually copied in: bare, a data URL, quoted,
 * inside CSS url(...) or inside an img tag. Returns null when it is not an image.
 */
export function parseImageBase64(input: string): DecodedImage | null {
  let text = input.trim()
  text = text.match(/src\s*=\s*["']([^"']+)["']/i)?.[1] ?? text.match(/url\(\s*["']?([^"')]+)["']?\s*\)/i)?.[1] ?? text
  text = text.replace(/^["'`]+|["'`;,]+$/g, '')
  const parts = toImageDataUrl(text)?.match(/^data:(image\/[\w.+-]+);base64,([\s\S]*)$/)
  if (!parts) return null
  const data = parts[2].replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  const length = data.replace(/=+$/, '').length
  if (!length || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || length % 4 === 1) return null
  return { dataUrl: `data:${parts[1]};base64,${data}`, mime: parts[1], bytes: Math.floor((length * 3) / 4) }
}

/** The forms an image's data URL is usually pasted into code as. */
export function base64Snippets(dataUrl: string) {
  return [
    { id: 'data-url', label: 'Data URL', value: dataUrl },
    { id: 'raw', label: 'Base64 only', value: dataUrl.slice(dataUrl.indexOf(',') + 1) },
    { id: 'html', label: 'HTML', value: `<img src="${dataUrl}" alt="">` },
    { id: 'css', label: 'CSS', value: `background-image: url("${dataUrl}");` },
  ]
}
