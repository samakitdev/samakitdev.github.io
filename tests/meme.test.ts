import { describe, expect, it } from 'vitest'
import { clampPlace, dragSize, handleAngle, MAX_SIZE, MIN_SIZE, newText, normalizeAngle, wrapText } from '@/utils/meme'

const measure = (line: string) => line.length

describe('wrapText', () => {
  it('breaks at spaces to fit the width', () => {
    expect(wrapText('one two three', 7, measure)).toEqual(['one two', 'three'])
  })

  it('keeps the line breaks that were typed, including empty lines', () => {
    expect(wrapText('a\n\nb', 10, measure)).toEqual(['a', '', 'b'])
  })

  it('leaves a word that is too wide whole', () => {
    expect(wrapText('enormous no', 3, measure)).toEqual(['enormous', 'no'])
  })
})

describe('angles', () => {
  it('stays above -180 and up to 180', () => {
    expect(normalizeAngle(270)).toBe(-90)
    expect(normalizeAngle(-180)).toBe(180)
    expect(normalizeAngle(360)).toBe(0)
  })

  it('reads the handle clockwise from straight up, in steps', () => {
    expect(handleAngle(0, -10)).toBe(0)
    expect(handleAngle(10, 0)).toBe(90)
    expect(handleAngle(-10, 0)).toBe(-90)
    expect(handleAngle(10, -8, 15)).toBe(45)
  })
})

describe('resizing', () => {
  it('grows and shrinks with the distance from the centre, within limits', () => {
    expect(dragSize(0.1, 50, 100)).toBeCloseTo(0.2)
    expect(dragSize(0.1, 50, 25)).toBeCloseTo(0.05)
    expect(dragSize(0.1, 50, 5000)).toBe(MAX_SIZE)
    expect(dragSize(0.1, 50, 0)).toBe(MIN_SIZE)
    expect(dragSize(0.1, 0, 20)).toBe(0.1)
  })
})

describe('placing text', () => {
  it('puts the first at the top, the second at the bottom, then the middle', () => {
    const first = newText(1, [])
    const second = newText(2, [first])
    const third = newText(3, [first, second])
    expect([first.y < 0.5, second.y > 0.5, third.y > first.y && third.y < second.y]).toEqual([true, true, true])
  })

  it('gives a new text the style of the one before it', () => {
    const styled = { ...newText(1, []), color: '#ff0000', size: 0.2, angle: 30 }
    expect(newText(2, [styled])).toMatchObject({ color: '#ff0000', size: 0.2, angle: 0 })
  })

  it('keeps a centre on the picture', () => {
    expect([clampPlace(-1), clampPlace(0.3), clampPlace(2)]).toEqual([0, 0.3, 1])
  })
})
