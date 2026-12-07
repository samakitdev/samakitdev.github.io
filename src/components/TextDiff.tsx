import { useDeferredValue, useMemo, useState } from 'react'
import { Copy, Download, Shuffle, Trash2 } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { downloadText } from '@/lib/files'
import { diffLines, diffWords, formatDiff, sideBySide, type DiffLine, type Segment } from '@/utils/textDiff'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { cn } from '@/lib/utils'

const ROW = {
  same: { mark: ' ', className: '', word: '' },
  added: { mark: '+', className: 'bg-green-100 dark:bg-green-900/40', word: 'bg-green-300 dark:bg-green-600/60' },
  removed: { mark: '-', className: 'bg-red-100 dark:bg-red-900/40', word: 'bg-red-300 dark:bg-red-600/60' },
}

function Cell({ line, number, segments }: { line?: DiffLine; number?: number; segments?: Segment[] }) {
  // An empty cell keeps the two sides level where only one has a line.
  if (!line) return <div className="bg-muted/50" />
  return (
    <div className={cn('flex min-w-0 gap-2 px-2', ROW[line.type].className)}>
      <span className="w-8 shrink-0 select-none text-right text-muted-foreground">{number}</span>
      <span className="w-2 shrink-0 select-none">{ROW[line.type].mark}</span>
      <span className="min-w-0 whitespace-pre-wrap break-all">
        {segments
          ? segments.map((segment, i) =>
              segment.changed ? (
                <mark key={i} className={cn('rounded-sm text-foreground', ROW[line.type].word)}>{segment.text}</mark>
              ) : (
                <span key={i}>{segment.text}</span>
              )
            )
          : line.text}
      </span>
    </div>
  )
}

function compare(left: string, right: string, ignoreWhitespace: boolean, ignoreCase: boolean) {
  try {
    return { lines: diffLines(left, right, { ignoreWhitespace, ignoreCase }), error: null }
  } catch (e) {
    return { lines: [] as DiffLine[], error: (e as Error).message }
  }
}

export default function TextDiff() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false)
  const [ignoreCase, setIgnoreCase] = useState(false)
  const deferredLeft = useDeferredValue(left)
  const deferredRight = useDeferredValue(right)

  const { lines, error } = useMemo(
    () => compare(deferredLeft, deferredRight, ignoreWhitespace, ignoreCase),
    [deferredLeft, deferredRight, ignoreWhitespace, ignoreCase]
  )
  const rows = useMemo(
    () =>
      sideBySide(lines).map((row) => ({
        ...row,
        words:
          row.left?.type === 'removed' && row.right
            ? diffWords(row.left.text, row.right.text, { ignoreWhitespace, ignoreCase })
            : null,
      })),
    [lines, ignoreWhitespace, ignoreCase]
  )
  const added = lines.filter((l) => l.type === 'added').length
  const removed = lines.filter((l) => l.type === 'removed').length

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Text Diff</h1>
        <p className="text-sm text-muted-foreground">Compare two texts side by side, line by line</p>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={ignoreWhitespace} onChange={(e) => setIgnoreWhitespace(e.target.checked)} />
          Ignore spacing
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
          Ignore case
        </label>
        <Button variant="outline" size="sm" onClick={() => { setLeft(right); setRight(left) }}>
          <Shuffle className="h-4 w-4" />
          Swap
        </Button>
        <Button variant="outline" size="sm" onClick={() => { setLeft(''); setRight('') }}>
          <Trash2 className="h-4 w-4" />
          Clear
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { title: 'Original', value: left, set: setLeft },
          { title: 'Changed', value: right, set: setRight },
        ].map(({ title, value, set }) => (
          <Card key={title}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{title}</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <Textarea
                aria-label={title}
                placeholder={`Paste the ${title.toLowerCase()} text...`}
                spellCheck={false}
                className="h-48 resize-y font-mono text-sm"
                value={value}
                onChange={(e) => set(e.target.value)}
              />
            </CardContent>
          </Card>
        ))}
      </div>

      {(left || right) && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base">Differences</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{added} added</Badge>
              <Badge variant="secondary">{removed} removed</Badge>
              <Button variant="outline" size="sm" disabled={!lines.length} onClick={() => copyText(formatDiff(lines))}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" disabled={!lines.length} onClick={() => downloadText(formatDiff(lines), 'diff.txt')}>
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {error ? (
              <p role="alert" className="text-sm text-destructive">{error}</p>
            ) : (
              <>
                {!added && !removed && <p className="mb-2 text-sm text-green-600">No differences</p>}
                <div className="max-h-[32rem] overflow-auto rounded-md border font-mono text-xs">
                  {rows.map((row, i) => (
                    <div key={i} className="grid grid-cols-2 divide-x">
                      <Cell line={row.left} number={row.left?.oldNumber} segments={row.words?.left} />
                      <Cell line={row.right} number={row.right?.newNumber} segments={row.words?.right} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
