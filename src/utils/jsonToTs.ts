/** Everything seen at one position in the sample. */
interface Shape {
  primitives: Set<'string' | 'number' | 'boolean' | 'null'>
  array?: Shape
  object?: Map<string, { shape: Shape; optional: boolean }>
}

const empty = (): Shape => ({ primitives: new Set() })

function merge(a: Shape, b: Shape): Shape {
  const result: Shape = { primitives: new Set([...a.primitives, ...b.primitives]) }
  if (a.array || b.array) result.array = merge(a.array ?? empty(), b.array ?? empty())
  if (a.object && b.object) {
    result.object = new Map()
    for (const key of new Set([...a.object.keys(), ...b.object.keys()])) {
      const x = a.object.get(key)
      const y = b.object.get(key)
      result.object.set(key, {
        shape: x && y ? merge(x.shape, y.shape) : (x ?? y)!.shape,
        optional: !x || !y || x.optional || y.optional,
      })
    }
  } else {
    result.object = a.object ?? b.object
  }
  return result
}

function shapeOf(value: unknown): Shape {
  if (value === null) return { primitives: new Set(['null']) }
  if (Array.isArray(value)) return { primitives: new Set(), array: value.map(shapeOf).reduce(merge, empty()) }
  if (typeof value === 'object') {
    const fields = Object.entries(value).map(([k, v]) => [k, { shape: shapeOf(v), optional: false }] as const)
    return { primitives: new Set(), object: new Map(fields) }
  }
  return { primitives: new Set([typeof value as 'string' | 'number' | 'boolean']) }
}

function typeName(text: string): string {
  const name = text
    .split(/[^A-Za-z0-9]+/)
    .map((w) => w.slice(0, 1).toUpperCase() + w.slice(1))
    .join('')
  return /^[A-Za-z]/.test(name) ? name : `Type${name}`
}

function singular(name: string): string {
  if (/ies$/.test(name)) return name.replace(/ies$/, 'y')
  if (/(ss|x|ch|sh)es$/.test(name)) return name.slice(0, -2)
  if (/[^s]s$/.test(name)) return name.slice(0, -1)
  return `${name}Item`
}

// Names that would hide a built-in type.
const TAKEN = ['Array', 'Boolean', 'Date', 'Error', 'Function', 'Map', 'Number', 'Object', 'Record', 'Set', 'String', 'Symbol']

export function jsonToTypeScript(json: string, rootName = 'Root'): string {
  const shape = shapeOf(JSON.parse(json))
  const root = typeName(rootName.trim() || 'Root')
  const used = new Set([...TAKEN, root])
  const declarations: string[] = []
  const byBody = new Map<string, string>()

  function declare(object: NonNullable<Shape['object']>, hint: string, isRoot: boolean): string {
    const lines = [...object].map(([key, field]) => {
      const property = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)
      return `  ${property}${field.optional ? '?' : ''}: ${render(field.shape, typeName(key), false)}`
    })
    const body = lines.length ? `{\n${lines.join('\n')}\n}` : '{}'
    const existing = byBody.get(body)
    if (existing && !isRoot) return existing

    let name = hint
    if (!isRoot) for (let i = 2; used.has(name); i++) name = `${hint}${i}`
    used.add(name)
    byBody.set(body, name)
    declarations.push(`export interface ${name} ${body}`)
    return name
  }

  function render(s: Shape, hint: string, isRoot: boolean): string {
    const parts: string[] = [...s.primitives].filter((p) => p !== 'null')
    if (s.array) {
      const item = render(s.array, singular(hint), false)
      parts.push(item.includes(' | ') ? `(${item})[]` : `${item}[]`)
    }
    if (s.object) parts.push(declare(s.object, hint, isRoot))
    if (s.primitives.has('null')) parts.push('null')
    return parts.join(' | ') || 'unknown'
  }

  const isObject = shape.object && !shape.array && !shape.primitives.size
  const type = render(shape, root, Boolean(isObject))
  if (!isObject) declarations.push(`export type ${root} = ${type}`)
  return `${declarations.reverse().join('\n\n')}\n`
}
