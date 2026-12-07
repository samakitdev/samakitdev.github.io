/** Collage geometry, in pixels of the finished image. */
import type { Rect, Size } from './crop'

export type Layout = 'grid' | '2x1' | '2x2' | 'row' | 'column' | 'big-left' | 'big-top'

/** The layouts that hold a set number of photos. Their names are rows × columns. */
export const FIXED_PLACES: Partial<Record<Layout, number>> = { '2x1': 2, '2x2': 4 }

/** Which part of a photo shows when it is trimmed to its place: 0 to 1 on each axis. */
export interface Focus {
  x: number
  y: number
}

export const CENTRE: Focus = { x: 0.5, y: 0.5 }

/** Cuts `length` into `count` parts with `gap` between them, without rounding seams. */
function split(start: number, length: number, count: number, gap: number): [number, number][] {
  const part = (length - gap * (count - 1)) / count
  return Array.from({ length: count }, (_, i) => {
    const from = Math.round(start + i * (part + gap))
    return [from, Math.max(1, Math.round(start + i * (part + gap) + part) - from)]
  })
}

/** Rows of equal height. A last row with fewer photos stretches them to the full width. */
function grid(count: number, columns: number, area: Rect, gap: number): Rect[] {
  const rows = split(area.y, area.height, Math.ceil(count / columns), gap)
  return rows.flatMap(([y, height], row) =>
    split(area.x, area.width, Math.min(columns, count - row * columns), gap).map(([x, width]) => ({ x, y, width, height })),
  )
}

/**
 * A place for each of `count` photos (two at most in 2x1, four in 2x2) on a canvas of `size`, with `gap`
 * between them and around the edge. `columns` applies to the grid; 0 picks the squarest arrangement.
 */
export function collageCells(count: number, layout: Layout, size: Size, gap: number, columns = 0): Rect[] {
  if (count < 1) return []
  const area = { x: gap, y: gap, width: size.width - 2 * gap, height: size.height - 2 * gap }

  // A fixed number of equal places: unused ones stay empty, and any further photos have none.
  const places = FIXED_PLACES[layout]
  if (places) return grid(places, layout === '2x1' ? 1 : 2, area, gap).slice(0, count)

  if ((layout === 'big-left' || layout === 'big-top') && count > 1) {
    const rest = count - 1
    if (layout === 'big-left') {
      const wide = Math.round(((area.width - gap) * 2) / 3)
      const beside = { ...area, x: area.x + wide + gap, width: area.width - gap - wide }
      return [{ ...area, width: wide }, ...grid(rest, 1, beside, gap)]
    }
    const big = Math.round(((area.height - gap) * 2) / 3)
    const below = { ...area, y: area.y + big + gap, height: area.height - gap - big }
    return [{ ...area, height: big }, ...grid(rest, rest, below, gap)]
  }

  const across = layout === 'row' ? count : layout === 'column' ? 1 : columns || Math.ceil(Math.sqrt(count))
  return grid(count, Math.min(across, count), area, gap)
}

export const MAX_ZOOM = 4

/** Canvas pixels per photo pixel: just enough to fill the cell, times the zoom. */
const coverScale = (photo: Size, cell: Size, zoom: number) =>
  Math.max(cell.width / photo.width, cell.height / photo.height) * zoom

/** The part of the photo to draw so that it fills `cell` without stretching. */
export function coverSource(photo: Size, cell: Size, focus: Focus, zoom = 1): Rect {
  const scale = coverScale(photo, cell, zoom)
  const width = cell.width / scale
  const height = cell.height / scale
  return { x: (photo.width - width) * focus.x, y: (photo.height - height) * focus.y, width, height }
}

/** The focus after the photo is dragged by (dx, dy) canvas pixels inside its cell. */
export function dragFocus(focus: Focus, dx: number, dy: number, photo: Size, cell: Size, zoom = 1): Focus {
  const scale = coverScale(photo, cell, zoom)
  const move = (value: number, by: number, spare: number) =>
    spare > 0.5 ? Math.min(1, Math.max(0, value - by / spare)) : value
  return {
    x: move(focus.x, dx, photo.width * scale - cell.width),
    y: move(focus.y, dy, photo.height * scale - cell.height),
  }
}

/** The list with the item at `from` moved to `to`; the ones between shift to make room. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
