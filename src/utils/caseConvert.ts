export function splitWords(text: string): string[] {
  return text
    .replace(/['’]/g, '')
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
}

const lower = (w: string) => w.toLowerCase()
const upper = (w: string) => w.toUpperCase()
const capital = (w: string) => upper(w.slice(0, 1)) + lower(w.slice(1))

const FORMS: [label: string, join: (words: string[]) => string][] = [
  ['camelCase', (w) => w.map((x, i) => (i ? capital(x) : lower(x))).join('')],
  ['PascalCase', (w) => w.map(capital).join('')],
  ['snake_case', (w) => w.map(lower).join('_')],
  ['CONSTANT_CASE', (w) => w.map(upper).join('_')],
  ['kebab-case', (w) => w.map(lower).join('-')],
  ['Title Case', (w) => w.map(capital).join(' ')],
  ['Sentence case', (w) => w.map((x, i) => (i ? lower(x) : capital(x))).join(' ')],
]

/** Converts each line on its own, so a list of names stays a list. */
export function convertCases(text: string): { label: string; value: string }[] {
  const lines = text.split(/\r?\n/).map(splitWords)
  return FORMS.map(([label, join]) => ({ label, value: lines.map(join).join('\n') }))
}
