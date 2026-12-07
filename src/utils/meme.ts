/** Text placement for the meme maker. */

export interface MemeText {
  id: number
  text: string
  /** The centre, from 0 to 1 across the picture, so it keeps its place when the photo changes. */
  x: number
  y: number
  /** Letter height as a share of the picture's width. */
  size: number
  /** Degrees clockwise, above -180 and up to 180. */
  angle: number
  font: string
  color: string
  outline: boolean
  outlineColor: string
}

export const LINE_HEIGHT = 1.25
export const MIN_SIZE = 0.02
export const MAX_SIZE = 0.3

/** The size of a text whose resize handle was dragged from `before` to `after` away from its centre. */
export function dragSize(size: number, before: number, after: number): number {
  if (!(before > 0)) return size
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, (size * after) / before))
}

/** The first text goes at the top, the second at the bottom, and later ones step down the middle. */
export function newText(id: number, existing: readonly MemeText[]): MemeText {
  const style = existing.at(-1) ?? { size: 0.1, font: 'anton', color: '#ffffff', outline: true, outlineColor: '#000000' }
  const y = existing.length === 0 ? 0.12 : existing.length === 1 ? 0.88 : 0.35 + ((existing.length - 2) % 4) * 0.1
  const { size, font, color, outline, outlineColor } = style
  return { id, text: 'YOUR TEXT', x: 0.5, y, size, angle: 0, font, color, outline, outlineColor }
}

/** Breaks lines at spaces to fit `maxWidth`. A single word that is too wide is left whole. */
export function wrapText(text: string, maxWidth: number, measure: (line: string) => number): string[] {
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = []
    for (const word of paragraph.split(' ')) {
      const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word
      if (lines.length && measure(joined) <= maxWidth) lines[lines.length - 1] = joined
      else lines.push(word)
    }
    return lines
  })
}

export function normalizeAngle(degrees: number): number {
  const turned = ((degrees % 360) + 360) % 360
  return turned > 180 ? turned - 360 : turned
}

/** The angle of a text whose turning handle, above it, is dragged to `dx`, `dy` from its centre. */
export function handleAngle(dx: number, dy: number, step = 1): number {
  const degrees = (Math.atan2(dx, -dy) * 180) / Math.PI
  return normalizeAngle(Math.round(degrees / step) * step)
}

/** Keeps a text's centre on the picture, so it can always be reached again. */
export const clampPlace = (value: number) => Math.min(1, Math.max(0, value))
