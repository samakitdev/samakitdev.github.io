import { describe, expect, it } from 'vitest'
import { tools } from '@/config/tools'
import { searchTools } from '@/utils/toolSearch'

const ids = (query: string) => searchTools(tools, query).map((t) => t.id)

describe('searchTools', () => {
  it('keeps every tool for a blank query', () => {
    expect(ids('  ')).toHaveLength(tools.length)
  })

  it('needs every word, in any order and case', () => {
    expect(ids('JSON schema')).toEqual(['json-schema'])
    expect(ids('schema json')).toEqual(['json-schema'])
  })

  it('looks in the title too, listing name matches first', () => {
    expect(ids('subnet')).toEqual(['cidr'])
    expect(ids('json')[0]).toBe('parser')
    expect(ids('hash').indexOf('hash')).toBeLessThan(ids('hash').indexOf('bcrypt'))
  })

  it('finds nothing for unknown words', () => {
    expect(ids('zzz')).toEqual([])
  })
})
