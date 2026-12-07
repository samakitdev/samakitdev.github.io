/** Largest single input worth saving; localStorage holds only a few MB in total. */
export const MAX_SAVED_CHARS = 500_000

const INPUT_FIELDS: Record<string, string[]> = {
  diff: ['left', 'right'],
  comparatorUi: ['ignorePaths'],
  parserInput: ['text'],
  base64Input: ['text'],
  markdownInput: ['text'],
  wordCounterInput: ['text'],
}

/**
 * Rewrites redux-persist's serialized state before it reaches storage: blanks inputs
 * that are too large, or all of them when the user has turned saving off.
 */
export function filterPersisted(serialized: string): string {
  const state: Record<string, string> = JSON.parse(serialized)
  const remember = state.prefs ? JSON.parse(state.prefs).rememberInputs !== false : true

  for (const [slice, fields] of Object.entries(INPUT_FIELDS)) {
    if (!state[slice]) continue
    const value = JSON.parse(state[slice])
    for (const field of fields) {
      if (!remember || (value[field]?.length ?? 0) > MAX_SAVED_CHARS) value[field] = ''
    }
    state[slice] = JSON.stringify(value)
  }
  return JSON.stringify(state)
}
