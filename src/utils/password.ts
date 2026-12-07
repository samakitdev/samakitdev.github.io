export const CHARACTER_SETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
}

export type CharacterSet = keyof typeof CHARACTER_SETS

export interface PasswordOptions {
  length: number
  sets: CharacterSet[]
  /** Leave out characters that are easy to mix up: I, l, 1, O, 0 and o. */
  excludeAmbiguous: boolean
}

function selectedSets({ sets, excludeAmbiguous }: PasswordOptions): string[] {
  return sets.map((set) => (excludeAmbiguous ? CHARACTER_SETS[set].replace(/[Il1O0o]/g, '') : CHARACTER_SETS[set]))
}

/** A uniform random integer from 0 to max - 1. Values that would bias the result are redrawn. */
function randomBelow(max: number): number {
  const limit = Math.floor(0x1_0000_0000 / max) * max
  const buffer = new Uint32Array(1)
  do {
    crypto.getRandomValues(buffer)
  } while (buffer[0] >= limit)
  return buffer[0] % max
}

/** A random password holding at least one character from every selected set. */
export function generatePassword(options: PasswordOptions): string {
  const sets = selectedSets(options)
  if (!sets.length) throw new Error('Choose at least one kind of character')
  if (!Number.isInteger(options.length) || options.length < sets.length) {
    throw new Error(`The length must be at least ${sets.length}`)
  }
  const pool = sets.join('')
  // Redrawing the whole password keeps every acceptable one equally likely.
  for (;;) {
    let password = ''
    for (let i = 0; i < options.length; i++) password += pool[randomBelow(pool.length)]
    if (sets.every((set) => [...set].some((c) => password.includes(c)))) return password
  }
}

/** Approximate strength in bits of a password generated with these options. */
export function entropyBits(options: PasswordOptions): number {
  const size = selectedSets(options).join('').length
  return size ? Math.floor(options.length * Math.log2(size)) : 0
}

export function strengthLabel(bits: number): 'Weak' | 'Fair' | 'Strong' | 'Very strong' {
  if (bits < 50) return 'Weak'
  if (bits < 70) return 'Fair'
  return bits < 100 ? 'Strong' : 'Very strong'
}
