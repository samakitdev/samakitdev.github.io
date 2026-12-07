export const MAX_RECENT = 5

/** The tool just opened goes first; each appears once. */
export function addRecent(recent: string[], id: string): string[] {
  return [id, ...recent.filter((other) => other !== id)].slice(0, MAX_RECENT)
}

export function toggleStar(starred: string[], id: string): string[] {
  return starred.includes(id) ? starred.filter((other) => other !== id) : [...starred, id]
}

/** Tools for the given ids, in that order. Ids of tools that no longer exist are skipped. */
export function toolsById<T extends { id: string }>(tools: T[], ids: string[]): T[] {
  return ids.flatMap((id) => tools.find((t) => t.id === id) ?? [])
}
