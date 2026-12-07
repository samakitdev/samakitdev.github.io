import type { Sponsor } from '@/config/sponsors'

export const MAX_SPONSOR_CARDS = 4

/** The sponsors to show on `today`, by the visitor's clock. */
export function activeSponsors(list: Sponsor[], today: Date): Sponsor[] {
  const pad = (n: number) => String(n).padStart(2, '0')
  const day = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  return list.filter((s) => !s.until || s.until >= day).slice(0, MAX_SPONSOR_CARDS)
}
