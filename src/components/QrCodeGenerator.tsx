import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { downloadBlob, downloadText } from '@/lib/files'
import { QR_LEVELS, qrPng, qrSvg, type QrLevel } from '@/utils/qr'
import { cn } from '@/lib/utils'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'

const PNG_SIZES = [256, 512, 1024]

export default function QrCodeGenerator() {
  // Not saved: the text may be a Wi-Fi password or a private link.
  const [text, setText] = useState('')
  const [level, setLevel] = useState<QrLevel>('M')
  const [size, setSize] = useState(512)
  const [result, setResult] = useState<{ svg?: string; error?: string }>({})

  useEffect(() => {
    if (!text) return
    let stale = false
    qrSvg(text, level).then(
      (svg) => !stale && setResult({ svg }),
      (e: Error) => !stale && setResult({ error: e.message }),
    )
    return () => { stale = true }
  }, [text, level])

  const svg = text ? result.svg : undefined
  const error = text ? result.error : undefined

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">QR Code Generator</h1>
        <p className="text-sm text-muted-foreground">Turn text or a link into a QR code</p>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <span className="text-sm text-muted-foreground">Error correction</span>
        <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
          {QR_LEVELS.map(({ value, label }) => (
            <button
              key={value}
              aria-pressed={level === value}
              className={cn('px-3 py-1 text-sm rounded-sm', level === value && 'bg-muted font-medium')}
              onClick={() => setLevel(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="pb-2 shrink-0">
            <CardTitle className="text-base">Text or link</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <Textarea
              aria-label="Text or link"
              placeholder="https://example.com"
              className="h-full w-full resize-none font-mono text-sm"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">QR code</CardTitle>
            {svg && (
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  aria-label="PNG size"
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                >
                  {PNG_SIZES.map((s) => <option key={s} value={s}>{s} px</option>)}
                </select>
                <Button variant="outline" size="sm" onClick={async () => downloadBlob(await qrPng(text, level, size), 'qr-code.png')}>
                  <Download className="h-4 w-4" />
                  PNG
                </Button>
                <Button variant="outline" size="sm" onClick={() => downloadText(svg, 'qr-code.svg', 'image/svg+xml')}>
                  <Download className="h-4 w-4" />
                  SVG
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex items-center justify-center">
            {svg ? (
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
                alt="QR code for the entered text"
                className="aspect-square h-auto max-h-full w-full max-w-sm object-contain rounded-md"
              />
            ) : error ? (
              <Badge variant="destructive">{error}</Badge>
            ) : (
              <span className="text-muted-foreground text-sm">Type something to see its QR code</span>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
