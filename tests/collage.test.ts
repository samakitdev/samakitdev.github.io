import { describe, expect, it } from 'vitest'
import { CENTRE, collageCells, coverSource, dragFocus, moveItem } from '../src/utils/collage'

const size = { width: 1000, height: 1000 }

describe('collageCells', () => {
  it('makes an even grid with the gap between and around', () => {
    expect(collageCells(4, 'grid', size, 10)).toEqual([
      { x: 10, y: 10, width: 485, height: 485 },
      { x: 505, y: 10, width: 485, height: 485 },
      { x: 10, y: 505, width: 485, height: 485 },
      { x: 505, y: 505, width: 485, height: 485 },
    ])
  })

  it('stretches a short last row to the full width', () => {
    expect(collageCells(3, 'grid', size, 0)[2]).toEqual({ x: 0, y: 500, width: 1000, height: 500 })
  })

  it('keeps four equal places in 2x2, whatever the count', () => {
    expect(collageCells(3, '2x2', size, 0)[2]).toEqual({ x: 0, y: 500, width: 500, height: 500 })
    expect(collageCells(6, '2x2', size, 0)).toHaveLength(4)
  })

  it('stacks two equal places in 2x1', () => {
    expect(collageCells(3, '2x1', size, 0)).toEqual([
      { x: 0, y: 0, width: 1000, height: 500 },
      { x: 0, y: 500, width: 1000, height: 500 },
    ])
  })

  it('follows the layout and column count', () => {
    expect(collageCells(4, 'row', size, 0).map((c) => c.y)).toEqual([0, 0, 0, 0])
    expect(collageCells(4, 'column', size, 0).map((c) => c.x)).toEqual([0, 0, 0, 0])
    expect(collageCells(6, 'grid', size, 0, 3)[3].y).toBe(500)
  })

  it('gives the first photo two thirds in the large layouts', () => {
    expect(collageCells(3, 'big-left', { width: 900, height: 600 }, 0)).toEqual([
      { x: 0, y: 0, width: 600, height: 600 },
      { x: 600, y: 0, width: 300, height: 300 },
      { x: 600, y: 300, width: 300, height: 300 },
    ])
    expect(collageCells(3, 'big-top', { width: 600, height: 900 }, 0)[1]).toEqual({ x: 0, y: 600, width: 300, height: 300 })
  })

  it('stays inside the canvas for every layout and count', () => {
    for (const layout of ['grid', 'row', 'column', 'big-left', 'big-top'] as const) {
      for (let count = 1; count <= 16; count++) {
        const cells = collageCells(count, layout, { width: 1080, height: 1350 }, 17)
        expect(cells).toHaveLength(count)
        for (const c of cells) {
          expect(c.x + c.width).toBeLessThanOrEqual(1063)
          expect(c.y + c.height).toBeLessThanOrEqual(1333)
          expect(Math.min(c.width, c.height)).toBeGreaterThan(0)
        }
      }
    }
  })

  it('has nothing to place without photos', () => {
    expect(collageCells(0, 'grid', size, 0)).toEqual([])
  })
})

describe('coverSource and dragFocus', () => {
  const photo = { width: 400, height: 200 }
  const cell = { width: 100, height: 100 }

  it('trims the longer side, around the focus', () => {
    expect(coverSource(photo, cell, CENTRE)).toEqual({ x: 100, y: 0, width: 200, height: 200 })
    expect(coverSource(photo, cell, { x: 1, y: 0.5 }).x).toBe(200)
  })

  it('shows less of the photo when zoomed, and lets both axes move', () => {
    expect(coverSource(photo, cell, CENTRE, 2)).toEqual({ x: 150, y: 50, width: 100, height: 100 })
    expect(dragFocus(CENTRE, 0, 25, photo, cell, 2)).toEqual({ x: 0.5, y: 0.25 })
  })

  it('moves the focus against the drag and stops at the edges', () => {
    expect(dragFocus(CENTRE, 25, 25, photo, cell)).toEqual({ x: 0.25, y: 0.5 })
    expect(dragFocus(CENTRE, -500, 0, photo, cell).x).toBe(1)
  })
})

describe('moveItem', () => {
  it('moves one item and shifts the rest, either way', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
  })
})
