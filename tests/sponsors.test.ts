import { describe, expect, it } from 'vitest'
import { sideSponsors, sponsors, type Sponsor } from '../src/config/sponsors'
import { activeSponsors } from '../src/utils/sponsors'

const sponsor = (id: string, until?: string): Sponsor => ({
  id, name: id, text: 'Text', url: 'https://example.com', logo: 'logo.png', until,
})
const today = new Date(2026, 11, 7, 23, 30)

describe('activeSponsors', () => {
  it('drops an expired sponsor and keeps one ending today', () => {
    const list = [sponsor('old', '2026-12-06'), sponsor('last-day', '2026-12-07'), sponsor('open')]
    expect(activeSponsors(list, today).map((s) => s.id)).toEqual(['last-day', 'open'])
  })

  it('returns four at most', () => {
    expect(activeSponsors(['a', 'b', 'c', 'd', 'e'].map((id) => sponsor(id)), today)).toHaveLength(4)
  })
})

describe('configured sponsors', () => {
  const all = [...sponsors, ...sideSponsors]

  it('have unique ids', () => {
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('have an https link, short text and a valid date', () => {
    for (const s of all) {
      expect(new URL(s.url).protocol, s.id).toBe('https:')
      expect(s.text.length, s.id).toBeLessThanOrEqual(80)
      if (s.until) {
        expect(s.until, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(new Date(s.until).toISOString().slice(0, 10), s.id).toBe(s.until)
      }
    }
  })
})
