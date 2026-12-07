import { useState, useCallback } from 'react'
import { Copy, RefreshCw, Plus, Minus } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { NIL_UUID, uuidV4, uuidV7 } from '@/utils/uuid'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { ScrollArea } from './ui/scroll-area'
import { cn } from '@/lib/utils'

type Version = 'v4' | 'v7' | 'nil'

function generateUUIDs(version: Version, count: number, upper: boolean): string[] {
  const generator = version === 'v4' ? uuidV4 : version === 'v7' ? () => uuidV7() : () => NIL_UUID
  const uuids = Array.from({ length: count }, () => generator())
  return upper ? uuids.map((u) => u.toUpperCase()) : uuids
}

export default function UUIDGenerator() {
  const [version, setVersion] = useState<Version>('v4')
  const [count, setCount] = useState(5)
  const [upper, setUpper] = useState(false)
  const [uuids, setUuids] = useState(() => generateUUIDs('v4', 5, false))

  const regenerate = useCallback(() => {
    setUuids(generateUUIDs(version, count, upper))
  }, [version, count, upper])

  const handleVersionChange = useCallback((v: Version) => {
    setVersion(v)
    setUuids(generateUUIDs(v, count, upper))
  }, [count, upper])

  const handleCopyAll = useCallback(async () => {
    await copyText(uuids.join('\n'))
  }, [uuids])

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">UUID Generator</h1>
        <p className="text-sm text-muted-foreground">Generate UUIDs (v4, v7, or Nil)</p>
      </div>

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
            {(['v4', 'v7', 'nil'] as Version[]).map((v) => (
              <button
                key={v}
                className={cn('px-3 py-1 text-sm rounded-sm', version === v && 'bg-muted font-medium')}
                onClick={() => handleVersionChange(v)}
              >
                UUID {v === 'nil' ? 'Nil' : v.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => setCount(Math.max(1, count - 1))}>
              <Minus className="h-3 w-3" />
            </Button>
            <span className="text-sm tabular-nums w-8 text-center">{count}</span>
            <Button variant="outline" size="sm" onClick={() => setCount(Math.min(100, count + 1))}>
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          <button
            className={cn('px-3 py-1 text-sm rounded-md border', upper && 'bg-muted font-medium')}
            onClick={() => { setUpper(!upper); setUuids(generateUUIDs(version, count, !upper)) }}
          >
            Aa
          </button>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleCopyAll} disabled={uuids.length === 0}>
            <Copy className="h-4 w-4" />
            Copy All
          </Button>
          <Button variant="outline" size="sm" onClick={regenerate}>
            <RefreshCw className="h-4 w-4" />
            Regenerate
          </Button>
        </div>
      </div>

      <Card className="flex flex-col flex-1 min-h-[16rem] md:min-h-0">
        <CardHeader className="pb-2 shrink-0">
          <CardTitle className="text-base">Generated UUIDs ({uuids.length})</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 p-4 pt-0">
          <ScrollArea className="h-full w-full rounded-md border bg-muted/30 p-3 font-mono text-sm">
            {uuids.map((uuid, i) => (
              <div key={i} className="flex items-center justify-between py-1 hover:bg-muted/50 rounded px-1 group">
                <span className="text-sm">{uuid}</span>
                <button className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground" onClick={() => copyText(uuid)}>
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
