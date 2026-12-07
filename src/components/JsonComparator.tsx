import { useRef, useCallback, useState, useMemo, useEffect } from 'react'
import { FileUp, Plus, Minus, AlertCircle, Eye, Shuffle, AlignStartVertical, CaseLower, Download, Trash2, ArrowDownUp, Filter, ClipboardList, ClipboardPaste, Search } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import { useJsonDiff } from '@/hooks/useJsonDiff'
import { setLeft as setReduxLeft, setRight as setReduxRight } from '@/store/slices/diffSlice'
import { setLeftView, setRightView, toggleCaseInsensitive, toggleIgnoreArrayOrder, toggleOnlyDifferences, setIgnorePaths } from '@/store/slices/comparatorUiSlice'
import type { RootState } from '@/store'
import { changedPaths, ROOT_KEY, type DiffNode, type DiffType } from '@/utils/differ'
import { jsonLineNumbers, searchKeys, textStats, type KeyMatches } from '@/utils/json'
import { copyText } from '@/lib/clipboard'
import { downloadText, takeFile } from '@/lib/files'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { cn } from '@/lib/utils'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'

type Marked = Exclude<DiffType, 'unchanged'>
type DiffMap = Map<string, Marked>
/** The key to reveal. `nonce` makes a repeat click on the same key count as new. */
type Highlight = { path: string; nonce: number } | null

const MARK: Record<Marked, { bg: string; ring: string }> = {
  added: { bg: 'bg-green-100 dark:bg-green-900/40 rounded', ring: 'ring-1 ring-green-500/60 ring-offset-1 rounded' },
  removed: { bg: 'bg-red-100 dark:bg-red-900/40 rounded', ring: 'ring-1 ring-red-500/60 ring-offset-1 rounded' },
  changed: { bg: 'bg-amber-100 dark:bg-amber-900/40 rounded', ring: 'ring-1 ring-amber-500/60 ring-offset-1 rounded' },
}

interface DiffPaths {
  /** Marked paths of each tree: removed ones exist only on the left, added only on the right. */
  left: DiffMap
  right: DiffMap
  /** Paths with a difference somewhere below them. */
  parents: Set<string>
}

function buildDiffPaths(nodes: DiffNode[], prefix = '', paths: DiffPaths = { left: new Map(), right: new Map(), parents: new Set() }) {
  for (const node of nodes) {
    const path = prefix ? `${prefix}.${node.key}` : node.key === ROOT_KEY ? '' : node.key
    if (node.type !== 'unchanged') {
      if (node.type !== 'added') paths.left.set(path, node.type)
      if (node.type !== 'removed') paths.right.set(path, node.type)
      if (node.key !== ROOT_KEY) paths.parents.add(prefix)
    }
    if (node.children) buildDiffPaths(node.children, path, paths)
  }
  return paths
}

function formatPrimitive(val: unknown): string {
  if (val === null) return 'null'
  if (typeof val === 'string') return JSON.stringify(val)
  return String(val)
}

/** What both trees need to know about a document, beyond its values. */
interface TreeInfo {
  lines: Map<string, number>
  matches: KeyMatches
  /** The search text, so that a new search opens the way to its matches again. */
  term: string
}

function JsonTree({
  data,
  diffMap,
  path = '',
  onKeyClick,
  idPrefix,
  highlight,
  initCollapsed = true,
  onlyUnder,
  info,
}: {
  data: unknown
  diffMap: DiffMap
  path?: string
  onKeyClick?: (path: string) => void
  idPrefix?: string
  highlight?: Highlight
  initCollapsed?: boolean
  /** When set, containers listed here show only their differing entries. */
  onlyUnder?: Set<string>
  info: TreeInfo
}) {
  const diffType = diffMap.get(path)
  const bgClass = diffType ? MARK[diffType].bg : ''

  if (data === null || typeof data !== 'object') {
    const cls = typeof data === 'string'
      ? 'text-green-700 dark:text-green-400'
      : 'text-blue-600 dark:text-blue-400'
    return (
      <span className={`${cls} ${bgClass} px-0.5`}>
        {formatPrimitive(data)}
      </span>
    )
  }

  const isArray = Array.isArray(data)
  const allEntries = isArray
    ? (data as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(data as Record<string, unknown>)
  const filtered = Boolean(onlyUnder?.has(path))
  const entries = filtered
    ? allEntries.filter(([key]) => diffMap.has(path ? `${path}.${key}` : key))
    : allEntries

  return (
    <span>
      <span className="text-muted-foreground">{isArray ? '[' : '{'}</span>
      <span className="block pl-4">
        {entries.map(([key, val], i) => (
          <JsonTreeNode
            key={key}
            entryKey={key}
            val={val}
            path={path}
            isArray={isArray}
            index={i}
            total={entries.length}
            diffMap={diffMap}
            onKeyClick={onKeyClick}
            idPrefix={idPrefix}
            highlight={highlight}
            initCollapsed={initCollapsed}
            onlyUnder={onlyUnder}
            info={info}
            showIndex={filtered}
          />
        ))}
      </span>
      <span className="text-muted-foreground">{isArray ? ']' : '}'}</span>
    </span>
  )
}

function JsonTreeNode({
  entryKey,
  val,
  path,
  isArray,
  index,
  total,
  diffMap,
  onKeyClick,
  idPrefix,
  highlight,
  initCollapsed,
  onlyUnder,
  info,
  showIndex,
}: {
  entryKey: string
  val: unknown
  path: string
  isArray: boolean
  index: number
  total: number
  diffMap: DiffMap
  onKeyClick?: (path: string) => void
  idPrefix?: string
  highlight?: Highlight
  initCollapsed: boolean
  onlyUnder?: Set<string>
  info: TreeInfo
  /** Array items are labelled with their index when some are hidden. */
  showIndex: boolean
}) {
  const childPath = path ? `${path}.${entryKey}` : entryKey
  const childType = diffMap.get(childPath)
  const isChildObj = val !== null && typeof val === 'object'
  const isTarget = highlight?.path === childPath
  const holdsTarget = Boolean(highlight?.path.startsWith(`${childPath}.`))
  const holdsMatch = info.matches.parents.has(childPath)
  const isMatch = info.matches.keys.has(childPath)
  const [collapsed, setCollapsed] = useState(isChildObj && initCollapsed && !holdsTarget && !holdsMatch)
  const nodeRef = useRef<HTMLDivElement>(null)
  const ring = childType ? MARK[childType].ring : ''
  const sep = index < total - 1 ? ',' : ''

  // Open the way to the highlighted key, then scroll the left tree to it once it exists.
  useEffect(() => {
    if (holdsTarget) setCollapsed(false)
  }, [highlight, holdsTarget])
  useEffect(() => {
    if (holdsMatch) setCollapsed(false)
  }, [info.term, holdsMatch])
  useEffect(() => {
    const node = nodeRef.current
    const viewport = node?.closest('[data-radix-scroll-area-viewport]')
    if (!isTarget || idPrefix !== 'left' || !node || !viewport) return
    const offset = node.getBoundingClientRect().top - viewport.getBoundingClientRect().top
    viewport.scrollBy({ top: offset - viewport.clientHeight / 2, behavior: 'smooth' })
  }, [highlight, isTarget, idPrefix])

  return (
    <div
      ref={nodeRef}
      className={cn(
        'px-0.5 scroll-m-4',
        isTarget && 'ring-2 ring-blue-500 ring-offset-2 rounded transition-all duration-300'
      )}
    >
      <span className="flex items-center gap-1 flex-wrap">
        {/* Positioned against the tree, so every number lines up in the left margin. */}
        <span aria-hidden className="absolute left-0 w-8 select-none text-right text-xs text-muted-foreground/60">
          {info.lines.get(childPath)}
        </span>
        {isChildObj && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-muted-foreground hover:text-foreground shrink-0"
          >
            {collapsed ? <Plus className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
          </button>
        )}
        <span
          className={cn(
            'text-purple-700 dark:text-purple-400 cursor-pointer hover:underline',
            isMatch && 'rounded bg-blue-200 dark:bg-blue-800/60'
          )}
          onClick={() => onKeyClick?.(childPath)}
        >
          {isArray ? (showIndex ? entryKey : '') : `"${entryKey}"`}
          <span className="text-muted-foreground">{isArray && !showIndex ? '' : ': '}</span>
        </span>
        {collapsed && isChildObj && (
          <span className={cn('text-xs text-muted-foreground', ring)}>
            {Array.isArray(val) ? `[${val.length}]` : `{${Object.keys(val as Record<string, unknown>).length}}`}
          </span>
        )}
        {!isChildObj && (
          <span className={cn('ml-0.5', ring)}>
            <JsonTree data={val} diffMap={diffMap} path={childPath} onKeyClick={onKeyClick} idPrefix={idPrefix} highlight={highlight} initCollapsed={initCollapsed} onlyUnder={onlyUnder} info={info} />
          </span>
        )}
        {(!isChildObj || collapsed) && <span className="text-muted-foreground">{sep}</span>}
      </span>
      {!collapsed && isChildObj && (
        <span className={ring || undefined}>
          <JsonTree data={val} diffMap={diffMap} path={childPath} onKeyClick={onKeyClick} idPrefix={idPrefix} highlight={highlight} initCollapsed={initCollapsed} onlyUnder={onlyUnder} info={info} />
        </span>
      )}
      {!collapsed && isChildObj && <span className="text-muted-foreground">{sep}</span>}
    </div>
  )
}

export default function JsonComparator() {
  const dispatch = useDispatch()
  const persistedLeft = useSelector((state: RootState) => state.diff.left)
  const persistedRight = useSelector((state: RootState) => state.diff.right)
  const caseInsensitive = useSelector((state: RootState) => state.comparatorUi.caseInsensitive)
  const ignoreArrayOrder = useSelector((state: RootState) => state.comparatorUi.ignoreArrayOrder)
  const onlyDifferences = useSelector((state: RootState) => state.comparatorUi.onlyDifferences)
  const leftView = useSelector((state: RootState) => state.comparatorUi.leftView)
  const rightView = useSelector((state: RootState) => state.comparatorUi.rightView)
  // Missing from state saved before this option existed.
  const ignorePaths = useSelector((state: RootState) => state.comparatorUi.ignorePaths ?? '')
  const parserText = useSelector((state: RootState) => state.parserInput.text)
  const [search, setSearch] = useState('')
  const [dragging, setDragging] = useState<'left' | 'right' | null>(null)

  const {
    left, right, setLeftInput, setRightInput,
    diffResult, stats,
    isValidLeft, isValidRight,
    parsedLeft, parsedRight,
  } = useJsonDiff(persistedLeft, persistedRight, caseInsensitive, ignoreArrayOrder, ignorePaths)

  const leftRef = useRef<HTMLTextAreaElement>(null)
  const rightRef = useRef<HTMLTextAreaElement>(null)
  const leftFileRef = useRef<HTMLInputElement>(null)
  const rightFileRef = useRef<HTMLInputElement>(null)
  const [highlight, setHighlight] = useState<Highlight>(null)
  const highlightTimeoutRef = useRef<number | null>(null)
  const [leftTreeKey, setLeftTreeKey] = useState(0)
  const [rightTreeKey, setRightTreeKey] = useState(0)
  const [leftInitCollapsed, setLeftInitCollapsed] = useState(!onlyDifferences)
  const [rightInitCollapsed, setRightInitCollapsed] = useState(!onlyDifferences)

  const diffPaths = useMemo(() => buildDiffPaths(diffResult), [diffResult])
  const onlyUnder = onlyDifferences ? diffPaths.parents : undefined
  const leftInfo = useMemo<TreeInfo>(
    () => ({ lines: jsonLineNumbers(parsedLeft), matches: searchKeys(parsedLeft, search), term: search }),
    [parsedLeft, search],
  )
  const rightInfo = useMemo<TreeInfo>(
    () => ({ lines: jsonLineNumbers(parsedRight), matches: searchKeys(parsedRight, search), term: search }),
    [parsedRight, search],
  )

  const handleLeftChange = useCallback(
    (text: string) => {
      setLeftInput(text)
      dispatch(setReduxLeft(text))
    },
    [setLeftInput, dispatch]
  )

  const handleRightChange = useCallback(
    (text: string) => {
      setRightInput(text)
      dispatch(setReduxRight(text))
    },
    [setRightInput, dispatch]
  )

  const handleFile = useCallback(
    (side: 'left' | 'right') => async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = takeFile(e)
      if (!file) return
      const text = await file.text()
      if (side === 'left') handleLeftChange(text)
      else handleRightChange(text)
    },
    [handleLeftChange, handleRightChange]
  )

  /** Lets a .json file be dropped on a panel. Dragged text is left to the browser. */
  const dropZone = (side: 'left' | 'right') => ({
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes('Files')) return
      e.preventDefault()
      setDragging(side)
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(null)
    },
    onDrop: async (e: React.DragEvent) => {
      setDragging(null)
      const file = e.dataTransfer.files[0]
      if (!file) return
      e.preventDefault()
      const text = await file.text()
      if (side === 'left') handleLeftChange(text)
      else handleRightChange(text)
    },
  })

  const handleKeyClick = useCallback((keyPath: string) => {
    setHighlight((prev) => ({ path: keyPath, nonce: (prev?.nonce ?? 0) + 1 }))
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current)
    highlightTimeoutRef.current = window.setTimeout(() => setHighlight(null), 5000)
  }, [])

  const formatJSON = useCallback((text: string): string | null => {
    try { return JSON.stringify(JSON.parse(text), null, 2) } catch { return null }
  }, [])

  const handleFormatBoth = useCallback(() => {
    const l = formatJSON(left)
    const r = formatJSON(right)
    if (l) handleLeftChange(l)
    if (r) handleRightChange(r)
  }, [left, right, formatJSON, handleLeftChange, handleRightChange])

  const handleSwap = useCallback(() => {
    handleLeftChange(right)
    handleRightChange(left)
  }, [left, right, handleLeftChange, handleRightChange])

  const handleClear = useCallback(() => {
    handleLeftChange('')
    handleRightChange('')
  }, [handleLeftChange, handleRightChange])

  const handleOnlyDifferences = useCallback(() => {
    // Open the trees when filtering, so the differences are visible at once.
    setLeftInitCollapsed(onlyDifferences)
    setRightInitCollapsed(onlyDifferences)
    dispatch(toggleOnlyDifferences())
  }, [onlyDifferences, dispatch])

  const handleDownload = useCallback(() => {
    function flatten(nodes: DiffNode[], prefix = ''): { path: string; type: DiffType; oldValue?: unknown; newValue?: unknown }[] {
      const result: { path: string; type: DiffType; oldValue?: unknown; newValue?: unknown }[] = []
      for (const n of nodes) {
        const p = prefix ? `${prefix}.${n.key}` : n.key
        result.push({ path: p, type: n.type, oldValue: n.oldValue, newValue: n.newValue })
        if (n.children) result.push(...flatten(n.children, p))
      }
      return result
    }
    const report = { summary: stats, details: flatten(diffResult) }
    downloadText(JSON.stringify(report, null, 2), 'diff-report.json', 'application/json')
  }, [stats, diffResult])

  const hasBothValid = parsedLeft !== undefined && parsedRight !== undefined

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex shrink-0 items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">JSON Comparator</h1>
          <p className="text-sm text-muted-foreground">Compare two JSON documents side by side</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {hasBothValid && (
            <>
              <Badge variant="secondary" className="gap-1">
                <Plus className="h-3 w-3 text-green-500" />
                {stats.added} added
              </Badge>
              <Badge variant="secondary" className="gap-1">
                <Minus className="h-3 w-3 text-red-500" />
                {stats.removed} removed
              </Badge>
              <Badge variant="secondary" className="gap-1">
                <AlertCircle className="h-3 w-3 text-amber-500" />
                {stats.changed} changed
              </Badge>
              {stats.added === 0 && stats.removed === 0 && stats.changed === 0 && (
                <span className="text-sm text-green-600 dark:text-green-400 font-medium">Identical</span>
              )}
            </>
          )}
          <Separator orientation="vertical" className="h-5" />
          <Button variant="outline" size="sm" onClick={handleFormatBoth} title="Pretty-print both sides">
            <AlignStartVertical className="h-4 w-4" />
            Format
          </Button>
          <Button variant="outline" size="sm" onClick={handleSwap} title="Swap left and right">
            <Shuffle className="h-4 w-4" />
            Swap
          </Button>
          <Button variant="outline" size="sm" onClick={handleClear} title="Clear both panels">
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>
            <Button
              variant={caseInsensitive ? 'default' : 'outline'}
              size="sm"
              onClick={() => dispatch(toggleCaseInsensitive())}
              title="Case-insensitive string comparison"
            >
              <CaseLower className="h-4 w-4" />
              Aa
            </Button>
            <Button
              variant={ignoreArrayOrder ? 'default' : 'outline'}
              size="sm"
              onClick={() => dispatch(toggleIgnoreArrayOrder())}
              aria-pressed={ignoreArrayOrder}
              title="Match array items wherever they are"
            >
              <ArrowDownUp className="h-4 w-4" />
              Ignore order
            </Button>
            <Button
              variant={onlyDifferences ? 'default' : 'outline'}
              size="sm"
              onClick={handleOnlyDifferences}
              aria-pressed={onlyDifferences}
              title="Hide unchanged values in the tree view"
            >
              <Filter className="h-4 w-4" />
              Only differences
            </Button>
            {hasBothValid && (
              <Button
                variant="outline"
                size="sm"
                disabled={!changedPaths(diffResult).length}
                onClick={() => copyText(changedPaths(diffResult).join('\n'))}
                title="Copy the paths of changed and added values"
              >
                <ClipboardList className="h-4 w-4" />
                Copy paths
              </Button>
            )}
            {hasBothValid && (
              <Button variant="outline" size="sm" onClick={handleDownload} title="Download diff report">
                <Download className="h-4 w-4" />
                Report
              </Button>
            )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <input
          aria-label="Paths to ignore"
          className="h-9 min-w-0 flex-1 rounded-md border bg-background px-3 font-mono text-sm"
          placeholder="Ignore paths, e.g. metadata.timestamp, items.*.id"
          spellCheck={false}
          value={ignorePaths}
          onChange={(e) => dispatch(setIgnorePaths(e.target.value))}
        />
        {hasBothValid && (leftView === 'tree' || rightView === 'tree') && (
          <label className="flex min-w-0 flex-1 items-center gap-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              aria-label="Search keys"
              className="h-9 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm"
              placeholder="Search keys in the trees"
              spellCheck={false}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search.trim() && (
              <span className="shrink-0 text-xs text-muted-foreground">
                {leftInfo.matches.keys.size} left · {rightInfo.matches.keys.size} right
              </span>
            )}
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className={cn('flex flex-col min-h-0', dragging === 'left' && 'ring-2 ring-blue-500')} {...dropZone('left')}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Left (Original)</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {hasBothValid && (
                <Button
                  variant={leftView === 'tree' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => dispatch(setLeftView(leftView === 'tree' ? 'edit' : 'tree'))}
                >
                  <Eye className="h-4 w-4" />
                  {leftView === 'tree' ? 'Edit' : 'Tree'}
                </Button>
              )}
              {hasBothValid && leftView === 'tree' && (
                <>
                  <Button variant="outline" size="sm" onClick={() => { setLeftInitCollapsed(false); setLeftTreeKey(k => k + 1) }}>
                    <Plus className="h-4 w-4" />
                    Expand
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setLeftInitCollapsed(true); setLeftTreeKey(k => k + 1) }}>
                    <Minus className="h-4 w-4" />
                    Collapse
                  </Button>
                </>
              )}
              {parserText.trim() && (
                <Button variant="outline" size="sm" onClick={() => handleLeftChange(parserText)} title="Use the JSON in the Parser tool">
                  <ClipboardPaste className="h-4 w-4" />
                  From Parser
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => leftFileRef.current?.click()}
              >
                <FileUp className="h-4 w-4" />
                Upload
              </Button>
              <input ref={leftFileRef} type="file" accept=".json" onChange={handleFile('left')} className="hidden" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 min-h-0 flex-col gap-1 p-4 pt-0">
            {hasBothValid && leftView === 'tree' ? (
              <ScrollArea className="flex-1 min-h-0 w-full rounded-md border bg-muted/30 p-3 font-mono text-sm">
                <div className="relative pl-10">
                <JsonTree info={leftInfo} key={`${leftTreeKey}-${onlyDifferences}`} data={parsedLeft} diffMap={diffPaths.left} onlyUnder={onlyUnder} idPrefix="left" highlight={highlight} initCollapsed={leftInitCollapsed} />
                </div>
              </ScrollArea>
            ) : (
              <Textarea
                ref={leftRef}
                placeholder='Paste original JSON...'
                className="flex-1 w-full resize-none font-mono text-sm"
                value={left}
                onChange={(e) => handleLeftChange(e.target.value)}
              />
            )}
            <p className="shrink-0 text-xs text-muted-foreground">
              {textStats(left)}
              {!isValidLeft && left.trim() && <span className="ml-2 text-destructive">Invalid JSON</span>}
            </p>
          </CardContent>
        </Card>

        <Card className={cn('flex flex-col min-h-0', dragging === 'right' && 'ring-2 ring-blue-500')} {...dropZone('right')}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Right (Changed)</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {hasBothValid && (
                <Button
                  variant={rightView === 'tree' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => dispatch(setRightView(rightView === 'tree' ? 'edit' : 'tree'))}
                >
                  <Eye className="h-4 w-4" />
                  {rightView === 'tree' ? 'Edit' : 'Tree'}
                </Button>
              )}
              {hasBothValid && rightView === 'tree' && (
                <>
                  <Button variant="outline" size="sm" onClick={() => { setRightInitCollapsed(false); setRightTreeKey(k => k + 1) }}>
                    <Plus className="h-4 w-4" />
                    Expand
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setRightInitCollapsed(true); setRightTreeKey(k => k + 1) }}>
                    <Minus className="h-4 w-4" />
                    Collapse
                  </Button>
                </>
              )}
              {parserText.trim() && (
                <Button variant="outline" size="sm" onClick={() => handleRightChange(parserText)} title="Use the JSON in the Parser tool">
                  <ClipboardPaste className="h-4 w-4" />
                  From Parser
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={() => rightFileRef.current?.click()}
              >
                <FileUp className="h-4 w-4" />
                Upload
              </Button>
              <input ref={rightFileRef} type="file" accept=".json" onChange={handleFile('right')} className="hidden" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 min-h-0 flex-col gap-1 p-4 pt-0">
            {hasBothValid && rightView === 'tree' ? (
              <ScrollArea className="flex-1 min-h-0 w-full rounded-md border bg-muted/30 p-3 font-mono text-sm">
                <div className="relative pl-10">
                <JsonTree info={rightInfo} key={`${rightTreeKey}-${onlyDifferences}`} data={parsedRight} diffMap={diffPaths.right} onlyUnder={onlyUnder} idPrefix="right" onKeyClick={ignoreArrayOrder ? undefined : handleKeyClick} highlight={highlight} initCollapsed={rightInitCollapsed} />
                </div>
              </ScrollArea>
            ) : (
              <Textarea
                ref={rightRef}
                placeholder='Paste changed JSON...'
                className="flex-1 w-full resize-none font-mono text-sm"
                value={right}
                onChange={(e) => handleRightChange(e.target.value)}
              />
            )}
            <p className="shrink-0 text-xs text-muted-foreground">
              {textStats(right)}
              {!isValidRight && right.trim() && <span className="ml-2 text-destructive">Invalid JSON</span>}
            </p>
          </CardContent>
        </Card>
      </div>

      {!hasBothValid && (left.trim() || right.trim()) && (
        <Card className="shrink-0">
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            Enter valid JSON on both sides to see the comparison
          </CardContent>
        </Card>
      )}
    </div>
  )
}
