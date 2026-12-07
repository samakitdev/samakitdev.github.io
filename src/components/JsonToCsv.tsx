import { useState, useCallback, useRef } from 'react'
import { Copy, Download, ArrowRight, FileUp } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { downloadText, takeFile } from '@/lib/files'
import { csvToJson, jsonToCsv } from '@/utils/csv'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { cn } from '@/lib/utils'

type Mode = 'json-to-csv' | 'csv-to-json'

export default function CsvConverter() {
  const [mode, setMode] = useState<Mode>('json-to-csv')
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState('output.csv')
  const [detectTypes, setDetectTypes] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const convert = useCallback((text: string, name: string) => {
    try {
      const result = mode === 'json-to-csv'
        ? jsonToCsv(JSON.parse(text))
        : JSON.stringify(csvToJson(text, { detectTypes }), null, 2)
      setOutput(result)
      setError(result ? null : 'No data to convert')
      setFileName(name)
    } catch (e) {
      setError((e as Error).message)
      setOutput('')
    }
  }, [mode, detectTypes])

  const handleConvert = useCallback(() => {
    if (!input.trim()) { setOutput(''); setError(null); return }
    convert(input, mode === 'json-to-csv' ? 'data.csv' : 'data.json')
  }, [input, mode, convert])

  const handleDownload = useCallback(() => {
    if (output) downloadText(output, fileName, mode === 'json-to-csv' ? 'text/csv' : 'application/json')
  }, [output, fileName, mode])

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = takeFile(e)
    if (!file) return
    const text = await file.text()
    setInput(text)
    convert(text, mode === 'json-to-csv'
      ? file.name.replace(/\.json$/i, '.csv')
      : file.name.replace(/\.csv$/i, '.json'))
  }, [mode, convert])

  const acceptType = mode === 'json-to-csv' ? '.json' : '.csv'
  const inputLabel = mode === 'json-to-csv' ? 'JSON' : 'CSV'
  const outputLabel = mode === 'json-to-csv' ? 'CSV' : 'JSON'
  const inputPlaceholder = mode === 'json-to-csv'
    ? 'Paste JSON array or object...\ne.g. [{ "name": "Alice", "age": 30 }]'
    : 'Paste CSV data...\nFirst row must be headers'

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">CSV ↔ JSON</h1>
        <p className="text-sm text-muted-foreground">Convert between CSV and JSON formats</p>
      </div>

      <div className="flex items-center gap-4 shrink-0 flex-wrap">
        <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
          {(['json-to-csv', 'csv-to-json'] as Mode[]).map((m) => (
            <button
              key={m}
              className={cn('px-3 py-1 text-sm rounded-sm', mode === m && 'bg-muted font-medium')}
              onClick={() => { setMode(m); setInput(''); setOutput(''); setError(null) }}
            >
              {m === 'json-to-csv' ? 'JSON → CSV' : 'CSV → JSON'}
            </button>
          ))}
        </div>
        {mode === 'csv-to-json' && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <input
              type="checkbox"
              checked={detectTypes}
              onChange={(e) => { setDetectTypes(e.target.checked); setOutput('') }}
            />
            Detect numbers, booleans and null
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">{inputLabel} Input</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <FileUp className="h-4 w-4" />
                Upload
              </Button>
              <input ref={fileRef} type="file" accept={acceptType} onChange={handleFileUpload} className="hidden" />
              <Button size="sm" onClick={handleConvert} disabled={!input.trim()}>
                <ArrowRight className="h-4 w-4" />
                Convert
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <Textarea
              placeholder={inputPlaceholder}
              className="h-full w-full resize-none font-mono text-sm"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            {error && (
              <div className="mt-2 shrink-0">
                <Badge variant="destructive">{error}</Badge>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">{outputLabel} Output</CardTitle>
            {output && (
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => copyText(output)}>
                  <Copy className="h-4 w-4" />
                  Copy
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownload}>
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            {output ? (
              <ScrollArea className="h-full w-full rounded-md border bg-muted/30 p-3 font-mono text-xs">
                <pre className="text-xs">{output}</pre>
              </ScrollArea>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                Paste {inputLabel} and click Convert
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
