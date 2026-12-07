// Runs patterns off the main thread, so a runaway one can be stopped instead of freezing the page.
import { runRegex, type RegexResult } from './regex'

export interface RegexRequest {
  pattern: string
  flags: string
  text: string
  replacement: string | null
}

export type RegexResponse = { result: RegexResult } | { error: string }

self.onmessage = (e: MessageEvent<RegexRequest>) => {
  const { pattern, flags, text, replacement } = e.data
  let response: RegexResponse
  try {
    response = { result: runRegex(pattern, flags, text, replacement) }
  } catch (error) {
    response = { error: (error as Error).message }
  }
  self.postMessage(response)
}
