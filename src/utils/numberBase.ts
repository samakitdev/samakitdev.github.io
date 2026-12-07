const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const PREFIXES: Record<number, string> = { 2: '0b', 8: '0o', 16: '0x' }

/** Reads a whole number of any size. Spaces, underscores and the base's own prefix are allowed. */
export function parseInBase(input: string, base: number): bigint {
  let text = input.replace(/[\s_]/g, '').toLowerCase()
  const negative = text.startsWith('-')
  if (negative || text.startsWith('+')) text = text.slice(1)
  const prefix = PREFIXES[base]
  if (prefix && text.startsWith(prefix)) text = text.slice(2)
  if (!text) throw new Error('Enter a number.')

  let value = 0n
  for (const char of text) {
    const digit = DIGITS.indexOf(char)
    if (digit < 0 || digit >= base) throw new Error(`"${char}" is not a digit in base ${base}.`)
    value = value * BigInt(base) + BigInt(digit)
  }
  return negative ? -value : value
}
