/** Crop box geometry, in image pixels. */
export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Size {
  width: number
  height: number
}

/** 'move' drags the whole box; the others drag the sides named by their compass letters. */
export type Handle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

function whole(rect: Rect, bounds: Size): Rect {
  const width = clamp(Math.round(rect.width), 1, bounds.width)
  const height = clamp(Math.round(rect.height), 1, bounds.height)
  return {
    x: clamp(Math.round(rect.x), 0, bounds.width - width),
    y: clamp(Math.round(rect.y), 0, bounds.height - height),
    width,
    height,
  }
}

/** The whole image, or with a ratio (width ÷ height) the largest centred box of that shape. */
export function startCrop(bounds: Size, ratio: number | null): Rect {
  if (!ratio) return { x: 0, y: 0, width: bounds.width, height: bounds.height }
  const width = Math.min(bounds.width, bounds.height * ratio)
  const height = width / ratio
  return whole({ x: (bounds.width - width) / 2, y: (bounds.height - height) / 2, width, height }, bounds)
}

/**
 * The box after dragging `handle` by (dx, dy) from `rect`. It stays inside the image, and keeps
 * `ratio` when one is given.
 */
export function dragCrop(rect: Rect, handle: Handle, dx: number, dy: number, bounds: Size, ratio: number | null): Rect {
  if (handle === 'move') return whole({ ...rect, x: rect.x + dx, y: rect.y + dy }, bounds)

  const west = handle.includes('w')
  const east = handle.includes('e')
  const north = handle.includes('n')
  const south = handle.includes('s')
  const right = rect.x + rect.width
  const bottom = rect.y + rect.height

  if (!ratio) {
    const left = west ? clamp(rect.x + dx, 0, right - 1) : rect.x
    const top = north ? clamp(rect.y + dy, 0, bottom - 1) : rect.y
    const newRight = east ? clamp(right + dx, left + 1, bounds.width) : right
    const newBottom = south ? clamp(bottom + dy, top + 1, bounds.height) : bottom
    return whole({ x: left, y: top, width: newRight - left, height: newBottom - top }, bounds)
  }

  // The width that each direction of the drag asks for. A corner follows the larger one.
  const asked: number[] = []
  if (east || west) asked.push(rect.width + (east ? dx : -dx))
  if (north || south) asked.push((rect.height + (south ? dy : -dy)) * ratio)

  // The opposite side stays put; a side handle grows evenly about the centre of the other axis.
  const centreX = rect.x + rect.width / 2
  const centreY = rect.y + rect.height / 2
  const roomX = west ? right : east ? bounds.width - rect.x : 2 * Math.min(centreX, bounds.width - centreX)
  const roomY = north ? bottom : south ? bounds.height - rect.y : 2 * Math.min(centreY, bounds.height - centreY)

  const width = clamp(Math.max(...asked), 1, Math.min(roomX, roomY * ratio))
  const height = width / ratio
  return whole(
    {
      x: west ? right - width : east ? rect.x : centreX - width / 2,
      y: north ? bottom - height : south ? rect.y : centreY - height / 2,
      width,
      height,
    },
    bounds,
  )
}
