export interface DiffLine {
  type: 'same' | 'added' | 'removed'
  text: string
  /** The original wording of a matching line, when it differs from `text`. */
  oldText?: string
  oldNumber?: number
  newNumber?: number
}

export interface TextDiffOptions {
  ignoreWhitespace?: boolean
  ignoreCase?: boolean
}

/** Limit on (differing old lines) x (differing new lines), to keep memory in check. */
const MAX_CELLS = 4_000_000

const splitLines = (text: string) => (text === '' ? [] : text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'))

/** Line-by-line comparison based on the longest common subsequence. */
export function diffLines(oldText: string, newText: string, options: TextDiffOptions = {}): DiffLine[] {
  const before = splitLines(oldText)
  const after = splitLines(newText)
  const normalize = (line: string) => {
    let key = line
    if (options.ignoreWhitespace) key = key.replace(/\s+/g, ' ').trim()
    if (options.ignoreCase) key = key.toLowerCase()
    return key
  }
  const a = before.map(normalize)
  const b = after.map(normalize)

  // Matching lines at both ends need no table.
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }

  const rows = endA - start
  const columns = endB - start
  if (rows * columns > MAX_CELLS) throw new Error('These texts are too large and too different to compare here')

  // length[i][j]: common subsequence length of a[start+i..endA] and b[start+j..endB].
  const width = columns + 1
  const length = new Uint32Array((rows + 1) * width)
  for (let i = rows - 1; i >= 0; i--) {
    for (let j = columns - 1; j >= 0; j--) {
      length[i * width + j] =
        a[start + i] === b[start + j]
          ? length[(i + 1) * width + j + 1] + 1
          : Math.max(length[(i + 1) * width + j], length[i * width + j + 1])
    }
  }

  const result: DiffLine[] = []
  const same = (i: number, j: number) =>
    result.push({
      type: 'same',
      text: after[j],
      ...(before[i] !== after[j] && { oldText: before[i] }),
      oldNumber: i + 1,
      newNumber: j + 1,
    })
  const removed = (i: number) => result.push({ type: 'removed', text: before[i], oldNumber: i + 1 })
  const added = (j: number) => result.push({ type: 'added', text: after[j], newNumber: j + 1 })

  for (let k = 0; k < start; k++) same(k, k)
  let i = 0
  let j = 0
  while (i < rows || j < columns) {
    if (i < rows && j < columns && a[start + i] === b[start + j]) same(start + i++, start + j++)
    else if (i < rows && (j === columns || length[(i + 1) * width + j] >= length[i * width + j + 1])) removed(start + i++)
    else added(start + j++)
  }
  for (let k = 0; endA + k < a.length; k++) same(endA + k, endB + k)
  return result
}

/** One row of the side-by-side view: the old line on the left, the new one on the right. */
export interface DiffRow {
  left?: DiffLine
  right?: DiffLine
}

/** Puts each run of removed lines next to the added lines that replace it. */
export function sideBySide(lines: DiffLine[]): DiffRow[] {
  const rows: DiffRow[] = []
  let removed: DiffLine[] = []
  let added: DiffLine[] = []
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++) rows.push({ left: removed[i], right: added[i] })
    removed = []
    added = []
  }
  for (const line of lines) {
    if (line.type === 'removed') removed.push(line)
    else if (line.type === 'added') added.push(line)
    else {
      flush()
      // With spacing or case ignored, the two sides of a matching line can still differ.
      rows.push({ left: { ...line, text: line.oldText ?? line.text }, right: line })
    }
  }
  flush()
  return rows
}

export interface Segment {
  text: string
  changed: boolean
}

/** Longer lines are marked as a whole, to keep typing responsive. */
const MAX_LINE_CHARS = 2000

/**
 * Finds the words and symbols that differ between a removed line and the line that replaced it.
 * Null when they have nothing in common (or are too long), so the whole line is the change.
 */
export function diffWords(oldLine: string, newLine: string, options: TextDiffOptions = {}) {
  if (oldLine.length > MAX_LINE_CHARS || newLine.length > MAX_LINE_CHARS) return null
  // One token per line lets the line comparison do the work.
  const tokens = (line: string) => (line.match(/\s+|[\p{L}\p{M}\p{N}_]+|[^\s\p{L}\p{M}\p{N}_]/gu) ?? []).join('\n')
  const parts = diffLines(tokens(oldLine), tokens(newLine), options)
  if (!parts.some((p) => p.type === 'same' && p.text.trim())) return null

  const left: Segment[] = []
  const right: Segment[] = []
  const push = (side: Segment[], text: string, changed: boolean) => {
    if (options.ignoreWhitespace && !text.trim()) changed = false
    const last = side[side.length - 1]
    if (last && last.changed === changed) last.text += text
    else side.push({ text, changed })
  }
  for (const part of parts) {
    if (part.type !== 'added') push(left, part.oldText ?? part.text, part.type === 'removed')
    if (part.type !== 'removed') push(right, part.text, part.type === 'added')
  }
  return { left, right }
}

/** The comparison as text, with +, - and space prefixes. */
export function formatDiff(lines: DiffLine[]): string {
  const prefix = { same: ' ', added: '+', removed: '-' }
  return lines.map((line) => `${prefix[line.type]} ${line.text}`).join('\n')
}
