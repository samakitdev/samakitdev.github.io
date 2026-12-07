export type DiffType = 'added' | 'removed' | 'changed' | 'unchanged'

export interface DiffNode {
  key: string
  type: DiffType
  oldValue?: unknown
  newValue?: unknown
  children?: DiffNode[]
}

/** Key used when the two documents differ at the top level itself. */
export const ROOT_KEY = '(root)'

function getType(val: unknown): string {
  if (val === null) return 'null'
  if (Array.isArray(val)) return 'array'
  return typeof val
}

export interface DiffOptions {
  caseInsensitive?: boolean
  ignoreArrayOrder?: boolean
  /** Paths to leave out, split into keys. "*" stands for any one key. */
  ignore?: string[][]
}

/** "meta.time, items.*.id" → keys of each path. */
export function parseIgnorePaths(text: string): string[][] {
  return text.split(/[,\n]/).map((p) => p.trim()).filter(Boolean).map((p) => p.split('.'))
}

function ignored(path: string[], options: DiffOptions): boolean {
  return Boolean(
    options.ignore?.some((p) => p.length === path.length && p.every((key, i) => key === '*' || key === path[i])),
  )
}

/** A string that is equal for two values exactly when they count as equal under the options. */
function fingerprint(value: unknown, options: DiffOptions, path: string[]): string {
  if (Array.isArray(value)) {
    return `[${value.map((v, i) => fingerprint(v, options, [...path, String(i)])).sort().join(',')}]`
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
      .filter(([k]) => !ignored([...path, k], options))
      .map(([k, v]) => `${JSON.stringify(k)}:${fingerprint(v, options, [...path, k])}`)
    return `{${entries.sort().join(',')}}`
  }
  const text = typeof value === 'string' && options.caseInsensitive ? value.toLowerCase() : value
  return JSON.stringify(text)
}

/**
 * Pairs equal items wherever they are. What is left over is removed (keyed by its old index)
 * or added (keyed by its new index).
 */
function diffUnordered(oldItems: unknown[], newItems: unknown[], options: DiffOptions, path: string[]): DiffNode[] {
  const unmatched = new Map<string, number[]>()
  oldItems.forEach((item, i) => {
    const print = fingerprint(item, options, [...path, String(i)])
    unmatched.set(print, [...(unmatched.get(print) ?? []), i])
  })

  const matched = new Set<number>()
  const added: DiffNode[] = []
  newItems.forEach((item, i) => {
    const index = unmatched.get(fingerprint(item, options, [...path, String(i)]))?.shift()
    if (index === undefined) added.push({ key: String(i), type: 'added', newValue: item })
    else matched.add(index)
  })

  const kept = oldItems.map((item, i): DiffNode =>
    matched.has(i)
      ? { key: String(i), type: 'unchanged', oldValue: item }
      : { key: String(i), type: 'removed', oldValue: item }
  )
  return [...kept, ...added].filter((node) => !ignored([...path, node.key], options))
}

function diffValue(key: string, oldVal: unknown, newVal: unknown, options: DiffOptions, path: string[]): DiffNode {
  const type = getType(oldVal)

  if (type === getType(newVal) && (type === 'object' || type === 'array')) {
    const children =
      type === 'array' && options.ignoreArrayOrder
        ? diffUnordered(oldVal as unknown[], newVal as unknown[], options, path)
        : diffChildren(oldVal as object, newVal as object, options, path)
    const hasChanges = children.some((c) => c.type !== 'unchanged')
    return { key, type: hasChanges ? 'changed' : 'unchanged', children }
  }

  const equal =
    oldVal === newVal ||
    (options.caseInsensitive &&
      typeof oldVal === 'string' && typeof newVal === 'string' &&
      oldVal.toLowerCase() === newVal.toLowerCase())
  return { key, type: equal ? 'unchanged' : 'changed', oldValue: oldVal, newValue: newVal }
}

function diffChildren(oldObj: object, newObj: object, options: DiffOptions, path: string[]): DiffNode[] {
  const before = new Map(Object.entries(oldObj))
  const after = new Map(Object.entries(newObj))

  const keys = [...new Set([...before.keys(), ...after.keys()])].filter((key) => !ignored([...path, key], options))
  return keys.map((key): DiffNode => {
    if (!before.has(key)) return { key, type: 'added', newValue: after.get(key) }
    if (!after.has(key)) return { key, type: 'removed', oldValue: before.get(key) }
    return diffValue(key, before.get(key), after.get(key), options, [...path, key])
  })
}

export function deepDiff(
  oldDoc: unknown,
  newDoc: unknown,
  caseInsensitive = false,
  ignoreArrayOrder = false,
  ignore: string[][] = [],
): DiffNode[] {
  const root = diffValue(ROOT_KEY, oldDoc, newDoc, { caseInsensitive, ignoreArrayOrder, ignore }, [])
  // Two objects (or two arrays) list their entries; anything else is a single root node.
  if (root.children) return root.children
  return root.type === 'unchanged' ? [] : [root]
}

/** Paths of values that were changed or added, for copying as a list. */
export function changedPaths(nodes: DiffNode[], prefix = ''): string[] {
  return nodes.flatMap((node) => {
    const path = prefix ? `${prefix}.${node.key}` : node.key
    if (node.children) return changedPaths(node.children, path)
    return node.type === 'changed' || node.type === 'added' ? [path] : []
  })
}
