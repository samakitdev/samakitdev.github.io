import { describe, expect, it } from 'vitest'
import { featuredIds, tools } from '@/config/tools'
import { addRecent, MAX_RECENT, toggleStar, toolsById } from '@/utils/toolLists'

describe('tool lists', () => {
  it('puts the latest tool first, once, and keeps only a few', () => {
    expect(addRecent(['a', 'b'], 'b')).toEqual(['b', 'a'])
    const full = Array.from({ length: MAX_RECENT }, (_, i) => `t${i}`)
    expect(addRecent(full, 'new')).toHaveLength(MAX_RECENT)
    expect(addRecent(full, 'new')[0]).toBe('new')
  })

  it('stars and unstars', () => {
    expect(toggleStar([], 'a')).toEqual(['a'])
    expect(toggleStar(['a', 'b'], 'a')).toEqual(['b'])
  })

  it('keeps the order of the ids and skips unknown ones', () => {
    expect(toolsById(tools, ['jwt', 'gone', 'parser']).map((t) => t.id)).toEqual(['jwt', 'parser'])
  })

  it('features only tools that exist', () => {
    expect(toolsById(tools, featuredIds)).toHaveLength(featuredIds.length)
  })
})
