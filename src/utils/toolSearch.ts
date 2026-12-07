/** Tools whose name or title contains every word of the query. A blank query keeps them all. */
export function searchTools<T extends { label: string; seoTitle: string }>(tools: T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word))
  // A match in the name is more likely what was meant than one in the longer title.
  const byName = tools.filter((t) => matches(t.label))
  return [...byName, ...tools.filter((t) => !byName.includes(t) && matches(`${t.label} ${t.seoTitle}`))]
}
