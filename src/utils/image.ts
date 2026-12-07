import { baseName } from './zip'

export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp'

export const IMAGE_TYPES: Record<ImageType, { label: string; extension: string }> = {
  'image/jpeg': { label: 'JPG', extension: 'jpg' },
  'image/png': { label: 'PNG', extension: 'png' },
  'image/webp': { label: 'WebP', extension: 'webp' },
}

// Larger canvases fail silently or exhaust memory in some browsers.
export const MAX_PIXELS = 40_000_000

export interface Resize {
  mode: 'none' | 'percent' | 'pixels'
  percent: number
  /** Pixels; null means "work it out from the other side". */
  width: number | null
  height: number | null
  /** With both sides given: fit inside them instead of stretching to them. */
  keepRatio: boolean
}

export function targetSize(width: number, height: number, resize: Resize): { width: number; height: number } {
  let w = width
  let h = height
  if (resize.mode === 'percent') {
    if (!(resize.percent > 0)) throw new Error('Enter a percentage above 0.')
    w = (width * resize.percent) / 100
    h = (height * resize.percent) / 100
  } else if (resize.mode === 'pixels') {
    const wide = resize.width && resize.width > 0 ? resize.width : null
    const high = resize.height && resize.height > 0 ? resize.height : null
    if (!wide && !high) throw new Error('Enter a width, a height or both.')
    if (wide && high && !resize.keepRatio) {
      w = wide
      h = high
    } else {
      const scale = Math.min(wide ? wide / width : Infinity, high ? high / height : Infinity)
      w = width * scale
      h = height * scale
    }
  }
  return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }
}

/** The format to save in. Formats a browser cannot write, such as GIF, become PNG. */
export function outputType(sourceType: string, choice: ImageType | 'same'): ImageType {
  if (choice !== 'same') return choice
  return sourceType in IMAGE_TYPES ? (sourceType as ImageType) : 'image/png'
}

/** `photo.heic` as JPG is `photo.jpg`; a name already in `taken` gets a number. */
export function outputName(name: string, type: ImageType, taken: Iterable<string> = []): string {
  const used = new Set([...taken].map((n) => n.toLowerCase()))
  const base = baseName(name)
  const { extension } = IMAGE_TYPES[type]
  let result = `${base}.${extension}`
  for (let i = 2; used.has(result.toLowerCase()); i++) result = `${base}-${i}.${extension}`
  return result
}

export function sizeChange(before: number, after: number): string {
  const percent = before ? Math.round((Math.abs(after - before) / before) * 100) : 0
  if (!percent) return 'same size'
  return `${percent}% ${after < before ? 'smaller' : 'larger'}`
}
