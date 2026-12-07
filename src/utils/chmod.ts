/** A file mode is a number from 0 to 0o7777: special bits, then owner, group and others. */
export function toOctal(mode: number): string {
  return mode.toString(8).padStart(mode > 0o777 ? 4 : 3, '0')
}

export function parseOctal(text: string): number {
  if (!/^[0-7]{3,4}$/.test(text)) throw new Error('Use three or four digits from 0 to 7.')
  return parseInt(text, 8)
}

// For owner, group and others: the shift of their rwx bits, their special bit and its letter.
const CLASSES = [
  { shift: 6, special: 0o4000, letter: 's' },
  { shift: 3, special: 0o2000, letter: 's' },
  { shift: 0, special: 0o1000, letter: 't' },
]

export function toSymbolic(mode: number): string {
  return CLASSES.map(({ shift, special, letter }) => {
    const bits = mode >> shift
    const execute = bits & 1 ? 'x' : '-'
    const last = mode & special ? (bits & 1 ? letter : letter.toUpperCase()) : execute
    return `${bits & 4 ? 'r' : '-'}${bits & 2 ? 'w' : '-'}${last}`
  }).join('')
}

/** Accepts "rwxr-xr-x", or the ten characters printed by `ls -l`. */
export function parseSymbolic(text: string): number {
  const body = /^[-dlcbps]?([r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-])[+.@]?$/.exec(text)?.[1]
  if (!body) throw new Error('Use nine characters such as rwxr-xr-x.')
  return CLASSES.reduce((mode, { shift, special }, i) => {
    const [r, w, x] = body.slice(i * 3, i * 3 + 3)
    const bits = (r === 'r' ? 4 : 0) | (w === 'w' ? 2 : 0) | ('xst'.includes(x) ? 1 : 0)
    return mode | (bits << shift) | ('sStT'.includes(x) ? special : 0)
  }, 0)
}
