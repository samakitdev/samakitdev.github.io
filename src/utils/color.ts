export interface Rgba {
  r: number
  g: number
  b: number
  /** 0 to 1 */
  a: number
}

const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n))
const round = (n: number, places = 0) => Math.round(n * 10 ** places) / 10 ** places

function channel(text: string, full: number): number {
  const n = Number(text.replace(/%$/, ''))
  if (text === '' || Number.isNaN(n)) throw new Error(`"${text}" is not a number.`)
  return clamp(text.endsWith('%') ? (n / 100) * full : n, full)
}

function fromHsl(h: number, s: number, l: number, a: number): Rgba {
  const k = (n: number) => (n + h / 30) % 12
  const f = (n: number) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))
  return { r: round(f(0) * 255), g: round(f(8) * 255), b: round(f(4) * 255), a }
}

/** Accepts #rgb, #rgba, #rrggbb, #rrggbbaa, rgb()/rgba() and hsl()/hsla(). */
export function parseColor(input: string): Rgba {
  const text = input.trim().toLowerCase()

  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text)?.[1]
  if (hex) {
    const full = hex.length < 5 ? [...hex].map((c) => c + c).join('') : hex
    const [r, g, b, a = 255] = full.match(/../g)!.map((pair) => parseInt(pair, 16))
    return { r, g, b, a: round(a / 255, 3) }
  }

  const call = /^(rgb|hsl)a?\((.*)\)$/.exec(text)
  const parts = call?.[2].split(/[\s,/]+/).filter(Boolean)
  if (!call || !parts || parts.length < 3 || parts.length > 4) {
    throw new Error('Enter a colour such as #3b82f6, rgb(59, 130, 246) or hsl(217, 91%, 60%).')
  }
  const a = parts[3] === undefined ? 1 : channel(parts[3], 1)
  if (call[1] === 'rgb') {
    const [r, g, b] = parts.slice(0, 3).map((p) => round(channel(p, 255)))
    return { r, g, b, a }
  }
  const hue = Number(parts[0].replace(/deg$/, ''))
  if (Number.isNaN(hue)) throw new Error(`"${parts[0]}" is not a hue.`)
  const percent = (p: string) => channel(p.endsWith('%') ? p : `${p}%`, 1)
  return fromHsl(((hue % 360) + 360) % 360, percent(parts[1]), percent(parts[2]), a)
}

export function toHex({ r, g, b, a }: Rgba): string {
  const pair = (n: number) => n.toString(16).padStart(2, '0')
  return `#${pair(r)}${pair(g)}${pair(b)}${a < 1 ? pair(Math.round(a * 255)) : ''}`
}

export function toRgb({ r, g, b, a }: Rgba): string {
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`
}

export function toHsl({ r, g, b, a }: Rgba): string {
  const [x, y, z] = [r / 255, g / 255, b / 255]
  const max = Math.max(x, y, z)
  const d = max - Math.min(x, y, z)
  const l = max - d / 2
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  const h = d === 0 ? 0 : max === x ? ((y - z) / d + 6) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4
  const body = `${round(h * 60)}, ${round(s * 100)}%, ${round(l * 100)}%`
  return a < 1 ? `hsla(${body}, ${a})` : `hsl(${body})`
}
