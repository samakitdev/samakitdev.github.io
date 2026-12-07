export interface ParseError {
  message: string
  line?: number
  col?: number
}

/**
 * `value` is undefined for empty or invalid text. That is unambiguous because JSON has no
 * undefined, whereas 0, false, null and "" are all valid documents.
 */
export function parseJson(text: string): { value: unknown; error: ParseError | null } {
  if (!text.trim()) return { value: undefined, error: null }
  try {
    return { value: JSON.parse(text), error: null }
  } catch (e) {
    const { message } = e as Error
    const position = message.match(/position\s+(\d+)/)
    if (!position) return { value: undefined, error: { message } }
    const pos = Number(position[1])
    const before = text.slice(0, pos)
    return {
      value: undefined,
      error: { message, line: before.split('\n').length, col: pos - before.lastIndexOf('\n') },
    }
  }
}

/** Looks up "users.0.name" or "store.items[0].price". Returns undefined if the path is absent. */
export function queryPath(value: unknown, path: string): unknown {
  let current = value
  for (const key of path.replace(/^\./, '').split(/\.|\[(\d+)\]/).filter(Boolean)) {
    if (current === null || typeof current !== 'object' || !Object.hasOwn(current, key)) return undefined
    current = (current as Record<string, unknown>)[key]
  }
  return current
}

const isContainer = (value: unknown): value is object => value !== null && typeof value === 'object'
const join = (path: string, key: string) => (path ? `${path}.${key}` : key)

/** The line each entry is on when the document is pretty-printed, keyed by its dotted path. */
export function jsonLineNumbers(value: unknown): Map<string, number> {
  const lines = new Map<string, number>()
  let line = 1
  const walk = (node: unknown, path: string) => {
    if (!isContainer(node)) return
    const entries = Object.entries(node)
    if (!entries.length) return
    for (const [key, child] of entries) {
      line++
      lines.set(join(path, key), line)
      walk(child, join(path, key))
    }
    line++ // the closing bracket
  }
  walk(value, '')
  return lines
}

export interface KeyMatches {
  /** Paths whose key contains the search text. */
  keys: Set<string>
  /** Paths that have a match somewhere below them. */
  parents: Set<string>
}

/** Finds object keys containing the text, ignoring case. */
export function searchKeys(value: unknown, text: string): KeyMatches {
  const matches: KeyMatches = { keys: new Set(), parents: new Set() }
  const term = text.trim().toLowerCase()
  const walk = (node: unknown, path: string): boolean => {
    if (!term || !isContainer(node)) return false
    let found = false
    for (const [key, child] of Object.entries(node)) {
      const here = !Array.isArray(node) && key.toLowerCase().includes(term)
      if (here) matches.keys.add(join(path, key))
      const below = walk(child, join(path, key))
      found ||= here || below
    }
    if (found) matches.parents.add(path)
    return found
  }
  walk(value, '')
  return matches
}

export function textStats(text: string): string {
  if (!text) return '0 characters'
  const count = (n: number, noun: string) => `${n.toLocaleString('en-US')} ${noun}${n === 1 ? '' : 's'}`
  const bytes = new TextEncoder().encode(text).length
  const size = bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`
  return `${count([...text].length, 'character')} · ${count(text.split('\n').length, 'line')} · ${size}`
}
