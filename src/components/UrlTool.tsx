import { useState, useMemo } from 'react'
import { Copy, ArrowRight } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { parseQuery } from '@/utils/query'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { ScrollArea } from './ui/scroll-area'
import { Badge } from './ui/badge'
import { cn } from '@/lib/utils'

type UrlMode = 'encode' | 'decode'

export default function UrlTool() {
  const [mode, setMode] = useState<UrlMode>('encode')
  const [input, setInput] = useState('')

  const output = useMemo(() => {
    if (!input.trim()) return ''
    try {
      if (mode === 'encode') return encodeURIComponent(input)
      return decodeURIComponent(input)
    } catch {
      return ''
    }
  }, [input, mode])

  const error = useMemo(() => {
    if (!input.trim()) return null
    if (mode === 'decode') {
      try {
        decodeURIComponent(input)
        return null
      } catch {
        return 'Invalid URI encoding — contains malformed percent-sequences'
      }
    }
    return null
  }, [input, mode])

  const queryParams = useMemo(() => (mode === 'decode' ? parseQuery(input) : []), [input, mode])

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">URL Encoder / Decoder</h1>
        <p className="text-sm text-muted-foreground">Encode and decode URL components, parse query strings</p>
      </div>

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
          {(['encode', 'decode'] as UrlMode[]).map((m) => (
            <button
              key={m}
              className={cn('px-3 py-1 text-sm rounded-sm', mode === m && 'bg-muted font-medium')}
              onClick={() => setMode(m)}
            >
              {m === 'encode' ? 'Encode' : 'Decode'}
            </button>
          ))}
        </div>
        {error && <Badge variant="destructive" className="text-xs">{error}</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="pb-2 shrink-0">
            <CardTitle className="text-base">Input</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <Textarea
              placeholder={mode === 'encode' ? 'Enter text to URL-encode...' : 'Enter URL-encoded string to decode...'}
              className="h-full w-full resize-none font-mono text-sm"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Output</CardTitle>
            {output && (
              <Button variant="outline" size="sm" onClick={() => copyText(output)}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-3">
            <Textarea
              readOnly
              placeholder="Output will appear here..."
              className="flex-1 w-full resize-none font-mono text-sm"
              value={output}
            />
            {queryParams.length > 0 && (
              <div className="shrink-0">
                <p className="text-xs text-muted-foreground mb-1">Parsed query parameters:</p>
                <ScrollArea className="max-h-40 rounded-md border bg-muted/30 p-2">
                  {queryParams.map(([key, vals]) => (
                    <div key={key} className="flex items-start gap-2 text-xs py-0.5">
                      <span className="text-purple-600 dark:text-purple-400 font-medium shrink-0">{key}</span>
                      <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />
                      <span className="text-muted-foreground break-all">{vals.join(', ')}</span>
                    </div>
                  ))}
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
