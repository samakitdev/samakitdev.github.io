/** Adults read English silently at about 238 words a minute, and speak at about 130. */
export const READING_WPM = 238
export const SPEAKING_WPM = 130

export interface TextCounts {
  words: number
  characters: number
  charactersNoSpaces: number
  sentences: number
  paragraphs: number
}

// Scripts written without spaces between words need a dictionary to split them.
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
const HAS_WORD = /[\p{L}\p{N}]/u

const wordSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' })
const sentenceSegmenter = new Intl.Segmenter(undefined, { granularity: 'sentence' })
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

function countWords(line: string): number {
  let words = 0
  // Dashes join words without spaces; a hyphenated word stays one word.
  for (const token of line.split(/[\s–—]+/)) {
    if (UNSPACED.test(token)) {
      for (const part of wordSegmenter.segment(token)) if (part.isWordLike) words++
    } else if (HAS_WORD.test(token)) {
      words++
    }
  }
  return words
}

export function countText(text: string): TextCounts {
  const counts: TextCounts = { words: 0, characters: 0, charactersNoSpaces: 0, sentences: 0, paragraphs: 0 }
  // Line by line: segmenting one very long string is slow in some browsers.
  for (const line of text.split(/\r\n|\r|\n/)) {
    counts.words += countWords(line)
    // A grapheme is what a reader sees as one character, such as an emoji or an accented letter.
    for (const { segment } of graphemeSegmenter.segment(line)) {
      counts.characters++
      if (segment.trim()) counts.charactersNoSpaces++
    }
    if (!line.trim()) continue
    counts.paragraphs++
    for (const { segment } of sentenceSegmenter.segment(line)) if (HAS_WORD.test(segment)) counts.sentences++
  }
  // Line breaks count as characters, as they do in a text box.
  counts.characters += text.match(/\r\n|\r|\n/g)?.length ?? 0
  return counts
}

/** Time to get through `words` at `wpm`, such as "45 sec" or "3 min 10 sec". */
export function duration(words: number, wpm: number): string {
  const seconds = Math.ceil((words * 60) / wpm)
  if (seconds < 60) return `${seconds} sec`
  const rest = seconds % 60
  return `${Math.floor(seconds / 60)} min${rest ? ` ${rest} sec` : ''}`
}
