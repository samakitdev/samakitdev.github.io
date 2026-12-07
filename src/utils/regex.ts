export const MAX_MATCHES = 1000

export interface RegexMatch {
  index: number
  text: string
  /** Capture groups in order. `value` is null for a group that took no part in the match. */
  groups: { name: string; value: string | null }[]
}

export interface RegexResult {
  matches: RegexMatch[]
  /** True if there were more than MAX_MATCHES. */
  truncated: boolean
  /** The text after replacement, or null if no replacement was asked for. */
  replaced: string | null
}

/** Names of the capture groups in the order they open; unnamed ones are numbered. */
function groupNames(source: string): string[] {
  const names: string[] = []
  // Consume escapes and character classes first, so a "(" inside them is not counted.
  const token = /\\.|\[(?:\\.|[^\]\\])*\]|\((?:\?<([^=!>][^>]*)>|(?!\?))/g
  for (const match of source.matchAll(token)) {
    if (match[0].startsWith('(')) names.push(match[1] ?? String(names.length + 1))
  }
  return names
}

/** Throws if the pattern or flags are invalid. */
export function runRegex(pattern: string, flags: string, text: string, replacement: string | null = null): RegexResult {
  const regex = new RegExp(pattern, flags)
  const names = groupNames(pattern)
  const matches: RegexMatch[] = []
  let truncated = false

  const add = (match: RegExpExecArray | RegExpMatchArray) => {
    matches.push({
      index: match.index ?? 0,
      text: match[0],
      groups: match.slice(1).map((value, i) => ({ name: names[i] ?? String(i + 1), value: value ?? null })),
    })
  }

  if (regex.global) {
    for (const match of text.matchAll(regex)) {
      if (matches.length === MAX_MATCHES) {
        truncated = true
        break
      }
      add(match)
    }
  } else {
    const match = regex.exec(text)
    if (match) add(match)
  }

  regex.lastIndex = 0
  return { matches, truncated, replaced: replacement === null ? null : text.replace(regex, replacement) }
}

/** Splits the text into plain and matched pieces for highlighting. */
export function highlight(text: string, matches: RegexMatch[]): { text: string; match: boolean }[] {
  const pieces: { text: string; match: boolean }[] = []
  let end = 0
  for (const match of matches) {
    if (!match.text || match.index < end) continue
    if (match.index > end) pieces.push({ text: text.slice(end, match.index), match: false })
    pieces.push({ text: match.text, match: true })
    end = match.index + match.text.length
  }
  if (end < text.length) pieces.push({ text: text.slice(end), match: false })
  return pieces
}
