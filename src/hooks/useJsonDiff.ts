import { useState, useMemo } from 'react'
import { deepDiff, parseIgnorePaths, type DiffNode } from '@/utils/differ'
import { parseJson } from '@/utils/json'

function count(nodes: DiffNode[], totals = { added: 0, removed: 0, changed: 0 }) {
  for (const node of nodes) {
    if (node.type !== 'unchanged') totals[node.type]++
    if (node.children) count(node.children, totals)
  }
  return totals
}

export function useJsonDiff(initialLeft = '', initialRight = '', caseInsensitive = false, ignoreArrayOrder = false, ignorePaths = '') {
  const [left, setLeftInput] = useState(initialLeft)
  const [right, setRightInput] = useState(initialRight)
  const parsedLeft = useMemo(() => parseJson(left).value, [left])
  const parsedRight = useMemo(() => parseJson(right).value, [right])

  const diffResult = useMemo(() => {
    if (parsedLeft === undefined || parsedRight === undefined) return []
    return deepDiff(parsedLeft, parsedRight, caseInsensitive, ignoreArrayOrder, parseIgnorePaths(ignorePaths))
  }, [parsedLeft, parsedRight, caseInsensitive, ignoreArrayOrder, ignorePaths])

  const stats = useMemo(() => count(diffResult), [diffResult])

  return {
    left, right, setLeftInput, setRightInput,
    diffResult, stats,
    isValidLeft: !left.trim() || parsedLeft !== undefined,
    isValidRight: !right.trim() || parsedRight !== undefined,
    parsedLeft, parsedRight,
  }
}
