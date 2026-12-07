import { useState, useCallback, useMemo } from 'react'
import { parseJson, queryPath } from '@/utils/json'

export function useJsonParser(initialInput = '') {
  const [input, setInput] = useState(initialInput)
  const { value: parsed, error } = useMemo(() => parseJson(input), [input])

  const formatted = useMemo(() => (parsed === undefined ? '' : JSON.stringify(parsed, null, 2)), [parsed])
  const minified = useMemo(() => (parsed === undefined ? '' : JSON.stringify(parsed)), [parsed])
  const queryValue = useCallback((path: string) => queryPath(parsed, path), [parsed])

  return { input, parsed, error, formatted, minified, parse: setInput, queryValue }
}
