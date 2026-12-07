function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return ''
  const s = String(val)
  return /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function flattenInto(out: [string, unknown][], value: unknown, prefix: string) {
  if (value === null || typeof value !== 'object') {
    out.push([prefix || 'value', value])
    return
  }
  if (Array.isArray(value)) {
    if (value.every((v) => v === null || typeof v !== 'object')) {
      out.push([prefix || 'value', value.join('; ')])
    } else {
      value.forEach((item, i) => flattenInto(out, item, `${prefix}[${i}]`))
    }
    return
  }
  const entries = Object.entries(value)
  if (entries.length === 0) out.push([prefix || '(empty)', ''])
  for (const [key, val] of entries) flattenInto(out, val, prefix ? `${prefix}.${key}` : key)
}

export function jsonToCsv(json: unknown): string {
  const items = Array.isArray(json) ? json : [json]
  if (items.length === 0) return ''
  const rows = items.map((item) => {
    const pairs: [string, unknown][] = []
    flattenInto(pairs, item, '')
    return new Map(pairs)
  })
  const keys = [...new Set(rows.flatMap((row) => [...row.keys()]))]
  const lines = [keys, ...rows.map((row) => keys.map((k) => row.get(k)))].map((cells) => {
    const line = cells.map(escapeCSV).join(',')
    // A lone empty cell would otherwise be read back as a blank line.
    return line === '' ? '""' : line
  })
  return lines.join('\n')
}

/** RFC 4180 parser. Quoted fields may contain commas, quotes and line breaks. */
export function parseCSV(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let quoted = false

  const endRow = () => {
    row.push(field)
    if (row.length > 1 || row[0] !== '' || quoted) rows.push(row)
    row = []
    field = ''
    quoted = false
  }

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch !== '"') field += ch
      else if (src[i + 1] === '"') { field += '"'; i++ }
      else inQuotes = false
    } else if (ch === '"' && field === '') {
      inQuotes = true
      quoted = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      endRow()
    } else if (ch !== '\r' || src[i + 1] !== '\n') {
      field += ch
    }
  }
  if (inQuotes) throw new Error('Unterminated quoted field')
  endRow()
  return rows
}

// Converts only values that survive the trip: no leading zeros, hex, or lost digits.
function detectType(value: string): unknown {
  if (value === 'true') return true
  if (value === 'false') return false
  if (value === 'null') return null
  if (!/^-?(0|[1-9]\d*)(\.\d+)?$/.test(value)) return value
  const digits = value.replace(/^-?0*\.?0*|\./g, '').length
  const num = Number(value)
  const exact = value.includes('.') ? digits <= 15 : Number.isSafeInteger(num)
  return exact ? num : value
}

export function csvToJson(csv: string, { detectTypes = false } = {}): Record<string, unknown>[] {
  const rows = parseCSV(csv)
  if (rows.length < 2) throw new Error('CSV must have a header row and at least one data row')

  const seen = new Set<string>()
  const headers = rows[0].map((raw) => {
    const name = raw.trim()
    let unique = name
    for (let n = 2; seen.has(unique); n++) unique = `${name}_${n}`
    seen.add(unique)
    return unique
  })

  return rows.slice(1).map((fields) =>
    Object.fromEntries(
      headers.map((header, i) => {
        const value = fields[i] ?? ''
        return [header, detectTypes ? detectType(value) : value]
      })
    )
  )
}
