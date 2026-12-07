import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { highlight, MAX_MATCHES } from '@/utils/regex'
import type { RegexRequest, RegexResponse } from '@/utils/regex.worker'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { cn } from '@/lib/utils'

const TIMEOUT_MS = 2000

const FLAGS = [
  { flag: 'g', label: 'Global' },
  { flag: 'i', label: 'Ignore case' },
  { flag: 'm', label: 'Multiline' },
  { flag: 's', label: 'Dot all' },
  { flag: 'u', label: 'Unicode' },
]

export default function RegexTester() {
  const [pattern, setPattern] = useState('')
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState('')
  const [replace, setReplace] = useState(false)
  const [replacement, setReplacement] = useState('')
  const [response, setResponse] = useState<{ text: string; data: RegexResponse } | null>(null)

  useEffect(() => {
    if (!pattern) {
      setResponse(null)
      return
    }
    const worker = new Worker(new URL('../utils/regex.worker.ts', import.meta.url), { type: 'module' })
    let timeout = 0
    // Wait for a pause in typing before starting the clock.
    const delay = window.setTimeout(() => {
      timeout = window.setTimeout(() => {
        worker.terminate()
        setResponse({ text, data: { error: 'This pattern took too long and was stopped. Look for nested repetition.' } })
      }, TIMEOUT_MS)
      worker.onmessage = (e: MessageEvent<RegexResponse>) => {
        clearTimeout(timeout)
        setResponse({ text, data: e.data })
      }
      const request: RegexRequest = { pattern, flags, text, replacement: replace ? replacement : null }
      worker.postMessage(request)
    }, 150)
    return () => {
      clearTimeout(delay)
      clearTimeout(timeout)
      worker.terminate()
    }
  }, [pattern, flags, text, replace, replacement])

  const result = response && 'result' in response.data ? response.data.result : null
  const error = response && 'error' in response.data ? response.data.error : null

  const toggleFlag = (flag: string) => setFlags((f) => (f.includes(flag) ? f.replace(flag, '') : f + flag))

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Regex Tester</h1>
        <p className="text-sm text-muted-foreground">Test JavaScript regular expressions as you type</p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1 rounded-md border px-3 font-mono text-sm">
          <span className="text-muted-foreground">/</span>
          <input
            aria-label="Pattern"
            placeholder="Pattern"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent py-2 outline-none"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
          />
          <span className="text-muted-foreground">/{flags}</span>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {FLAGS.map(({ flag, label }) => (
            <label key={flag} className="flex items-center gap-1">
              <input type="checkbox" checked={flags.includes(flag)} onChange={() => toggleFlag(flag)} />
              {label} ({flag})
            </label>
          ))}
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
            Replace
          </label>
        </div>
        {replace && (
          <input
            aria-label="Replacement"
            placeholder="Replacement, for example $1 or $<name>"
            spellCheck={false}
            className="rounded-md border bg-transparent px-3 py-2 font-mono text-sm"
            value={replacement}
            onChange={(e) => setReplacement(e.target.value)}
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Test text</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <Textarea
                aria-label="Test text"
                placeholder="Enter text to search..."
                spellCheck={false}
                className="h-48 resize-y font-mono text-sm"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </CardContent>
          </Card>

          {result && response && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Highlighted</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 font-mono text-sm">
                  {highlight(response.text, result.matches).map((piece, i) =>
                    piece.match ? (
                      <mark key={i} className="rounded-sm bg-amber-300/70 text-foreground dark:bg-amber-600/60">{piece.text}</mark>
                    ) : (
                      <span key={i}>{piece.text}</span>
                    )
                  )}
                </pre>
              </CardContent>
            </Card>
          )}

          {result && result.replaced !== null && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base">Result of replacing</CardTitle>
                <Button variant="outline" size="sm" onClick={() => copyText(result.replaced ?? '')} aria-label="Copy result">
                  <Copy className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 font-mono text-sm">
                  {result.replaced}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {result ? `Matches (${result.matches.length}${result.truncated ? '+' : ''})` : 'Matches'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {!result && <p className="text-sm text-muted-foreground">Enter a pattern to see matches.</p>}
            {result?.truncated && <p className="mb-2 text-xs text-muted-foreground">Showing the first {MAX_MATCHES}.</p>}
            <ol className="flex max-h-[32rem] flex-col gap-2 overflow-auto">
              {result?.matches.map((match, i) => (
                <li key={i} className={cn('rounded-md border p-2 font-mono text-xs')}>
                  <div className="break-all">{match.text || '(empty match)'}</div>
                  <div className="text-muted-foreground">position {match.index}</div>
                  {match.groups.map((group) => (
                    <div key={group.name} className="break-all">
                      <span className="text-muted-foreground">{group.name}: </span>
                      {group.value ?? '(not matched)'}
                    </div>
                  ))}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
