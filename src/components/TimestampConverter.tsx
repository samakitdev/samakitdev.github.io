import { useState, useCallback, useMemo } from 'react'
import { Copy, RefreshCw, Clock } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { parseToDate } from '@/utils/timestamp'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'

const LOCALES = [
  { label: 'UTC', tz: 'UTC' },
  { label: 'Local', tz: Intl.DateTimeFormat().resolvedOptions().timeZone },
  { label: 'US/Eastern', tz: 'America/New_York' },
  { label: 'US/Pacific', tz: 'America/Los_Angeles' },
  { label: 'Europe/London', tz: 'Europe/London' },
  { label: 'Europe/Berlin', tz: 'Europe/Berlin' },
  { label: 'Asia/Tokyo', tz: 'Asia/Tokyo' },
  { label: 'Asia/Shanghai', tz: 'Asia/Shanghai' },
  { label: 'Asia/Kolkata', tz: 'Asia/Kolkata' },
  { label: 'Australia/Sydney', tz: 'Australia/Sydney' },
]

function formatDate(d: Date, tz: string): string {
  return d.toLocaleString('en-CA', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .replace(',', '')
}

function formatISO(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

export default function TimestampConverter() {
  const [input, setInput] = useState('')
  const [showAll, setShowAll] = useState(false)

  const date = useMemo(() => parseToDate(input), [input])

  const handleNow = useCallback(() => {
    setInput(String(Date.now()))
  }, [])

  const displayZones = showAll ? LOCALES : LOCALES.slice(0, 3)

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Timestamp Converter</h1>
        <p className="text-sm text-muted-foreground">Convert between Unix timestamps, ISO 8601, and human-readable dates</p>
      </div>

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex-1 flex items-center gap-2 flex-wrap">
          <input
            placeholder="Unix ms, Unix s, ISO 8601, or date string..."
            className="flex h-10 w-full max-w-xl rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <Button variant="outline" size="sm" onClick={handleNow}>
            <Clock className="h-4 w-4" />
            Now
          </Button>
          <Button variant="outline" size="sm" onClick={() => setInput('')}>
            <RefreshCw className="h-4 w-4" />
            Clear
          </Button>
        </div>
      </div>

      {date && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 flex-1 min-h-0 content-start">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">Unix Milliseconds</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <code className="text-sm font-mono">{date.getTime()}</code>
                <button className="text-muted-foreground hover:text-foreground" onClick={() => copyText(String(date.getTime()))}>
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">Unix Seconds</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <code className="text-sm font-mono">{Math.floor(date.getTime() / 1000)}</code>
                <button className="text-muted-foreground hover:text-foreground" onClick={() => copyText(String(Math.floor(date.getTime() / 1000)))}>
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground font-normal">ISO 8601</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <code className="text-sm font-mono">{formatISO(date)}</code>
                <button className="text-muted-foreground hover:text-foreground" onClick={() => copyText(formatISO(date))}>
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </CardContent>
          </Card>

          {displayZones.map((loc) => (
            <Card key={loc.label}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-muted-foreground font-normal">{loc.label}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <code className="text-sm font-mono">{formatDate(date, loc.tz)}</code>
                  <button className="text-muted-foreground hover:text-foreground" onClick={() => copyText(formatDate(date, loc.tz))}>
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}

          {LOCALES.length > 3 && (
            <div className="col-span-full">
              <button
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? 'Show less' : `Show all ${LOCALES.length} timezones`}
              </button>
            </div>
          )}
        </div>
      )}

      {input.trim() && !date && (
        <div className="flex items-center justify-center flex-1">
          <Badge variant="destructive">Could not parse as a valid date or timestamp</Badge>
        </div>
      )}

      {!input.trim() && (
        <div className="flex items-center justify-center flex-1 text-muted-foreground text-sm">
          Enter a Unix timestamp, ISO 8601 string, or date string
        </div>
      )}
    </div>
  )
}
