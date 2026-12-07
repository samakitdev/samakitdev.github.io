import { useState } from 'react'
import { describeCron, nextRuns, parseCron } from '@/utils/cron'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { cn } from '@/lib/utils'

const EXAMPLES = ['*/15 * * * *', '0 9 * * 1-5', '30 2 1 * *', '0 0 * * 0', '@daily']

function explain(expression: string, utc: boolean) {
  if (!expression.trim()) return { text: '', runs: [] as Date[], error: null }
  try {
    const cron = parseCron(expression)
    return { text: describeCron(cron), runs: nextRuns(cron, new Date(), 10, utc), error: null }
  } catch (e) {
    return { text: '', runs: [] as Date[], error: (e as Error).message }
  }
}

export default function CronExplainer() {
  const [expression, setExpression] = useState('0 9 * * 1-5')
  const [utc, setUtc] = useState(false)
  const { text, runs, error } = explain(expression, utc)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cron Expression Explainer</h1>
        <p className="text-sm text-muted-foreground">Read a cron schedule in plain English and see when it runs next</p>
      </div>

      <input
        aria-label="Cron expression"
        placeholder="minute hour day month weekday"
        spellCheck={false}
        className="rounded-md border bg-transparent px-3 py-2 font-mono text-lg"
        value={expression}
        onChange={(e) => setExpression(e.target.value)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Examples:</span>
        {EXAMPLES.map((example) => (
          <Button key={example} variant="outline" size="sm" className="font-mono" onClick={() => setExpression(example)}>
            {example}
          </Button>
        ))}
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {text && <p role="status" className="text-lg font-medium">{text}</p>}

      {text && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-base">Next runs</CardTitle>
            <div className="flex items-center gap-1 rounded-md border p-0.5">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  className={cn('rounded-sm px-3 py-1 text-sm', utc === value && 'bg-muted font-medium')}
                  onClick={() => setUtc(value)}
                >
                  {value ? 'UTC' : 'Local time'}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {runs.length ? (
              <ol className="flex flex-col gap-1 font-mono text-sm">
                {runs.map((run) => (
                  <li key={run.getTime()}>
                    {run.toLocaleString(undefined, {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: utc ? 'UTC' : undefined,
                    })}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">This schedule never runs: that date does not exist.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
