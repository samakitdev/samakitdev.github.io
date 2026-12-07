import { useRef, useState, useCallback } from 'react'
import {
  Braces,
  Minus,
  Plus,
  Copy,
  Download,
  FileUp,
  Search,
  Trash2,
} from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import { useJsonParser } from '@/hooks/useJsonParser'
import { setInputText } from '@/store/slices/parserInputSlice'
import { setView as setViewAction } from '@/store/slices/parserUiSlice'
import type { RootState } from '@/store'
import { copyText } from '@/lib/clipboard'
import { downloadText, takeFile } from '@/lib/files'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'

function JsonPretty({ data, indent = 0 }: { data: unknown; indent?: number }) {
  const pad = '  '.repeat(indent)

  if (data === null) return <span className="text-red-500 dark:text-red-400">null</span>
  if (typeof data === 'boolean') return <span className="text-orange-500 dark:text-orange-400">{String(data)}</span>
  if (typeof data === 'number') return <span className="text-blue-600 dark:text-blue-400">{String(data)}</span>
  if (typeof data === 'string') return <span className="text-green-700 dark:text-green-400">{JSON.stringify(data)}</span>

  if (Array.isArray(data)) {
    if (data.length === 0) return <span className="text-muted-foreground">[]</span>
    return (
      <span>
        <span className="text-muted-foreground">[</span>
        {'\n'}
        {data.map((item, i) => (
          <span key={i}>
            <span style={{ whiteSpace: 'pre' }}>{pad}  </span>
            <JsonPretty data={item} indent={indent + 1} />
            {i < data.length - 1 && <span className="text-muted-foreground">,</span>}
            {'\n'}
          </span>
        ))}
        <span style={{ whiteSpace: 'pre' }}>{pad}</span>
        <span className="text-muted-foreground">]</span>
      </span>
    )
  }

  const entries = Object.entries(data as Record<string, unknown>)
  if (entries.length === 0) return <span className="text-muted-foreground">{'{}'}</span>
  return (
    <span>
      <span className="text-muted-foreground">{'{'}</span>
      {'\n'}
      {entries.map(([key, val], i) => (
        <span key={key}>
          <span style={{ whiteSpace: 'pre' }}>{pad}  </span>
          <span className="text-purple-700 dark:text-purple-400">"{key}"</span>
          <span className="text-muted-foreground">: </span>
          <JsonPretty data={val} indent={indent + 1} />
          {i < entries.length - 1 && <span className="text-muted-foreground">,</span>}
          {'\n'}
        </span>
      ))}
      <span style={{ whiteSpace: 'pre' }}>{pad}</span>
      <span className="text-muted-foreground">{'}'}</span>
    </span>
  )
}

function formatValue(val: unknown): string {
  if (val === null) return 'null'
  if (typeof val === 'string') return `"${val}"`
  if (typeof val === 'object') return ''
  return String(val)
}

function TreeView({ data, depth = 0 }: { data: unknown; depth?: number }) {
  const [collapsed, setCollapsed] = useState(depth > 1)
  const toggle = () => setCollapsed(!collapsed)

  if (data === null || typeof data !== 'object') {
    return (
      <div className="py-0.5 text-sm">
        <span className="text-blue-500 dark:text-blue-400">{formatValue(data)}</span>
      </div>
    )
  }

  const isArray = Array.isArray(data)
  const entries = isArray
    ? (data as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(data as Record<string, unknown>)
  const openBracket = isArray ? '[' : '{'
  const closeBracket = isArray ? ']' : '}'

  return (
    <div>
      <button onClick={toggle} className="flex items-center gap-1 py-0.5 text-sm hover:text-foreground/80">
        {collapsed ? <Plus className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
        <span className="text-muted-foreground">
          {isArray ? 'Array' : 'Object'}
        </span>
        <Badge variant="outline" className="ml-1 text-[10px] px-1 py-0">
          {entries.length}
        </Badge>
      </button>
      {!collapsed && (
        <div>
          <span className="text-sm text-muted-foreground">{openBracket}</span>
          {entries.map(([key, val]) => (
            <div key={key} className="flex">
              <span className="text-sm text-purple-600 dark:text-purple-400 ml-4">
                {isArray ? (
                  <span className="text-muted-foreground">{key}: </span>
                ) : (
                  <span>"{key}": </span>
                )}
              </span>
              {typeof val === 'object' && val !== null ? (
                <TreeView data={val} depth={depth + 1} />
              ) : (
                <span className="text-sm">
                  <span className={typeof val === 'string' ? 'text-green-600 dark:text-green-400' : 'text-blue-500 dark:text-blue-400'}>
                    {formatValue(val)}
                  </span>
                </span>
              )}
            </div>
          ))}
          <span className="text-sm text-muted-foreground ml-4">{closeBracket}</span>
        </div>
      )}
    </div>
  )
}

export default function JsonParser() {
  const dispatch = useDispatch()
  const persistedInput = useSelector((state: RootState) => state.parserInput.text)
  const persistedView = useSelector((state: RootState) => state.parserUi.view)
  const { input, parsed, error, formatted, minified, parse, queryValue } = useJsonParser(persistedInput)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [view, setView] = useState<'formatted' | 'minified' | 'tree'>(persistedView)
  const [query, setQuery] = useState('')
  const [queryResult, setQueryResult] = useState<string>('')

  const handleInput = useCallback(
    (text: string) => {
      parse(text)
      dispatch(setInputText(text))
      setQueryResult('')
    },
    [parse, dispatch]
  )

  const handleFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = takeFile(e)
      if (file) handleInput(await file.text())
    },
    [handleInput]
  )

  const handleQuery = useCallback(() => {
    if (!query.trim()) {
      setQueryResult('')
      return
    }
    const result = queryValue(query.trim())
    setQueryResult(result !== undefined ? JSON.stringify(result, null, 2) : 'undefined')
  }, [query, queryValue])

  const hasParsed = parsed !== undefined
  const displayText =
    view === 'formatted' ? formatted : view === 'minified' ? minified : formatted

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">JSON Parser</h1>
        <p className="text-sm text-muted-foreground">Validate, format, and explore JSON data</p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        {/* Input section */}
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Input</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" type="button" onClick={() => fileRef.current?.click()}>
                <FileUp className="h-4 w-4" />
                Upload
              </Button>
              <input ref={fileRef} type="file" accept=".json" onChange={handleFile} className="hidden" />
              {input && (
                <Button variant="outline" size="sm" onClick={() => { handleInput(''); setQuery('') }}>
                  <Trash2 className="h-4 w-4" />
                  Clear
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col">
            <Textarea
              ref={textareaRef}
              placeholder='Paste your JSON here... e.g. {"name": "Alice"}'
              className="flex-1 min-h-0 w-full resize-none font-mono text-sm"
              value={input}
              onChange={(e) => handleInput(e.target.value)}
            />
            {error && (
              <div className="mt-2 flex items-start gap-2 text-sm text-destructive shrink-0">
                <Badge variant="destructive" className="shrink-0">
                  {error.line && error.col ? `Line ${error.line}, Col ${error.col}` : 'Error'}
                </Badge>
                <span>{error.message}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Output section */}
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Output</CardTitle>
            {hasParsed && (
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant={view === 'formatted' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setView('formatted'); dispatch(setViewAction('formatted')) }}
                >
                  <Braces className="h-4 w-4" />
                  Pretty
                </Button>
                <Button
                  variant={view === 'minified' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setView('minified'); dispatch(setViewAction('minified')) }}
                >
                  <Minus className="h-4 w-4" />
                  Minify
                </Button>
                <Button
                  variant={view === 'tree' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => { setView('tree'); dispatch(setViewAction('tree')) }}
                >
                  <Braces className="h-4 w-4" />
                  Tree
                </Button>
                <Separator orientation="vertical" className="h-5" />
                <Button variant="outline" size="sm" onClick={() => copyText(displayText)}>
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadText(displayText, `output.${view}.json`, 'application/json')}
                >
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            {hasParsed && (
              view === 'tree' ? (
                <ScrollArea className="h-full w-full rounded-md border bg-muted/30 p-3 font-mono text-sm">
                  <TreeView data={parsed} />
                </ScrollArea>
              ) : view === 'formatted' ? (
                <ScrollArea className="h-full w-full rounded-md border bg-muted/30 p-3 font-mono text-sm whitespace-pre">
                  <JsonPretty data={parsed} />
                </ScrollArea>
              ) : (
                <ScrollArea className="h-full w-full rounded-md border bg-muted/30 p-3 font-mono text-sm">
                  <pre className="text-sm">
                    <code>{displayText}</code>
                  </pre>
                </ScrollArea>
              )
            )}
            {!hasParsed && input.trim() && (
              <p className="text-sm text-destructive">Invalid JSON</p>
            )}
            {!hasParsed && !input.trim() && (
              <p className="text-sm text-muted-foreground">Paste or upload JSON to see the output</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Path Query */}
      {hasParsed && (
        <div className="shrink-0 flex items-center gap-2 flex-wrap">
          <input
            placeholder="e.g. users.0.name or store.items[0].price"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
          />
          <Button size="sm" onClick={handleQuery}>
            <Search className="h-4 w-4" />
            Query
          </Button>
        </div>
      )}

      {queryResult && (
        <ScrollArea className="shrink-0 h-40 rounded-md border bg-muted/30 p-3 font-mono text-sm">
          <pre className="text-sm">
            <code>{queryResult}</code>
          </pre>
        </ScrollArea>
      )}
    </div>
  )
}
