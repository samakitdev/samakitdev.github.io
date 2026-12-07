import { useState, useEffect, useRef } from 'react'
import { Copy, FileUp } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { takeFile } from '@/lib/files'
import { computeHash, matchesHash, type HashAlg, type OutputFormat } from '@/utils/hash'
import SecureContextNotice from './SecureContextNotice'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { cn } from '@/lib/utils'

/** The whole file is read into memory, so very large ones are refused. */
const MAX_FILE_BYTES = 500 * 1024 * 1024

const algos: { value: HashAlg; label: string; bytes: number }[] = [
  { value: 'SHA-1', label: 'SHA-1', bytes: 20 },
  { value: 'SHA-256', label: 'SHA-256', bytes: 32 },
  { value: 'SHA-384', label: 'SHA-384', bytes: 48 },
  { value: 'SHA-512', label: 'SHA-512', bytes: 64 },
]

export default function HashGenerator() {
  const [input, setInput] = useState('')
  const [algo, setAlgo] = useState<HashAlg>('SHA-256')
  const [format, setFormat] = useState<OutputFormat>('hex')
  const [hashResult, setHashResult] = useState('')

  const [file, setFile] = useState<File | null>(null)
  const [expected, setExpected] = useState('')
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Ignore a digest that finishes after the input has moved on.
    let stale = false
    setHashResult('')
    setError(null)
    if ((!file && !input) || !globalThis.crypto?.subtle) return
    if (file && file.size > MAX_FILE_BYTES) {
      setError('Files over 500 MB cannot be hashed here')
      return
    }
    const data = file ? file.arrayBuffer() : Promise.resolve(new TextEncoder().encode(input))
    data
      .then((bytes) => computeHash(bytes, algo, format))
      .then((hash) => { if (!stale) setHashResult(hash) })
      .catch(() => { if (!stale) setError('The file could not be read') })
    return () => { stale = true }
  }, [input, file, algo, format])

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Hash Generator</h1>
        <p className="text-sm text-muted-foreground">Compute SHA hashes of text or files</p>
      </div>

      <SecureContextNotice />

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
            {algos.map((a) => (
              <button
                key={a.value}
                className={cn('px-3 py-1 text-sm rounded-sm', algo === a.value && 'bg-muted font-medium')}
                onClick={() => setAlgo(a.value)}
              >
                {a.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
            {(['hex', 'base64'] as OutputFormat[]).map((f) => (
              <button
                key={f}
                className={cn('px-3 py-1 text-sm rounded-sm', format === f && 'bg-muted font-medium')}
                onClick={() => setFormat(f)}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <Badge variant="outline" className="text-xs font-mono">{algo} • {format.toUpperCase()}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Input</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              {file && (
                <Button variant="outline" size="sm" onClick={() => setFile(null)}>
                  Use text
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <FileUp className="h-4 w-4" />
                Choose file
              </Button>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const chosen = takeFile(e)
                  if (chosen) setFile(chosen)
                }}
              />
            </div>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            {file ? (
              <p className="break-all rounded-md border p-3 text-sm">
                {file.name} ({file.size.toLocaleString()} bytes)
              </p>
            ) : (
              <Textarea
                placeholder="Enter text to hash..."
                className="h-full w-full resize-none font-mono text-sm"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Hash</CardTitle>
            {hashResult && (
              <Button variant="outline" size="sm" onClick={() => copyText(hashResult)}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-2">
            <Textarea
              readOnly
              placeholder="Hash will appear here..."
              className="flex-1 w-full resize-none font-mono text-xs"
              value={hashResult}
            />
            {hashResult && (
              <div className="shrink-0 text-xs text-muted-foreground">
                {hashResult.length} characters • {algos.find((a) => a.value === algo)?.bytes} bytes
              </div>
            )}
            {error && <p role="alert" className="shrink-0 text-sm text-destructive">{error}</p>}
            <input
              aria-label="Expected hash"
              placeholder="Paste an expected hash to compare..."
              spellCheck={false}
              className="shrink-0 rounded-md border bg-transparent px-3 py-2 font-mono text-xs"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
            />
            {hashResult && expected.trim() && (
              <p
                role="status"
                className={cn('shrink-0 text-sm', matchesHash(hashResult, expected, format) ? 'text-green-600' : 'text-destructive')}
              >
                {matchesHash(hashResult, expected, format) ? 'Hashes match' : 'Hashes do not match'}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
