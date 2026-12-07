import { decodeHTML, encodeNonAsciiHTML, escapeUTF8 } from 'entities'

/** `special` escapes & < > " ' only; `nonAscii` also turns accents, symbols and emoji into entities. */
export type EntityMode = 'special' | 'nonAscii'

export function encodeEntities(text: string, mode: EntityMode): string {
  return mode === 'special' ? escapeUTF8(text) : encodeNonAsciiHTML(text)
}

export function decodeEntities(text: string): string {
  return decodeHTML(text)
}
