import { describe, expect, it } from 'vitest'
import { dragCrop, startCrop } from '../src/utils/crop'

const bounds = { width: 400, height: 200 }
const box = { x: 100, y: 50, width: 100, height: 100 }

describe('startCrop', () => {
  it('takes the whole image when the shape is free', () => {
    expect(startCrop(bounds, null)).toEqual({ x: 0, y: 0, width: 400, height: 200 })
  })

  it('centres the largest box of a ratio', () => {
    expect(startCrop(bounds, 1)).toEqual({ x: 100, y: 0, width: 200, height: 200 })
    expect(startCrop(bounds, 4)).toEqual({ x: 0, y: 50, width: 400, height: 100 })
  })
})

describe('dragCrop', () => {
  it('moves the box without leaving the image', () => {
    expect(dragCrop(box, 'move', 1000, -1000, bounds, null)).toEqual({ x: 300, y: 0, width: 100, height: 100 })
  })

  it('resizes a free box and stops at the edges', () => {
    expect(dragCrop(box, 'se', 50, 1000, bounds, null)).toEqual({ x: 100, y: 50, width: 150, height: 150 })
    expect(dragCrop(box, 'w', -1000, 30, bounds, null)).toEqual({ x: 0, y: 50, width: 200, height: 100 })
  })

  it('never turns the box inside out', () => {
    expect(dragCrop(box, 'e', -500, 0, bounds, null)).toMatchObject({ x: 100, width: 1 })
    expect(dragCrop(box, 'n', 0, 500, bounds, null)).toMatchObject({ y: 149, height: 1 })
  })

  it('keeps the ratio from a corner, with the opposite corner fixed', () => {
    expect(dragCrop(box, 'se', 20, 0, bounds, 1)).toEqual({ x: 100, y: 50, width: 120, height: 120 })
    expect(dragCrop(box, 'nw', -20, 0, bounds, 1)).toEqual({ x: 80, y: 30, width: 120, height: 120 })
  })

  it('keeps the ratio when the image edge is reached', () => {
    expect(dragCrop(box, 'se', 1000, 1000, bounds, 1)).toEqual({ x: 100, y: 50, width: 150, height: 150 })
    expect(dragCrop(box, 'e', 1000, 0, bounds, 1)).toEqual({ x: 100, y: 0, width: 200, height: 200 })
  })
})
