import { useState } from 'react'
import { Copy, RefreshCw } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { entropyBits, generatePassword, strengthLabel, type CharacterSet, type PasswordOptions } from '@/utils/password'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

const SETS: { value: CharacterSet; label: string }[] = [
  { value: 'lowercase', label: 'a–z' },
  { value: 'uppercase', label: 'A–Z' },
  { value: 'digits', label: '0–9' },
  { value: 'symbols', label: 'Symbols' },
]

const DEFAULTS: PasswordOptions = {
  length: 20,
  sets: ['lowercase', 'uppercase', 'digits', 'symbols'],
  excludeAmbiguous: false,
}

function make(options: PasswordOptions, count: number): string[] {
  if (!options.sets.length) return []
  return Array.from({ length: count }, () => generatePassword(options))
}

export default function PasswordGenerator() {
  const [options, setOptions] = useState(DEFAULTS)
  const [count, setCount] = useState(5)
  const [passwords, setPasswords] = useState(() => make(DEFAULTS, 5))

  const update = (nextOptions: PasswordOptions, nextCount = count) => {
    setOptions(nextOptions)
    setCount(nextCount)
    setPasswords(make(nextOptions, nextCount))
  }

  const toggleSet = (set: CharacterSet) => {
    const sets = options.sets.includes(set) ? options.sets.filter((s) => s !== set) : [...options.sets, set]
    update({ ...options, sets })
  }

  const bits = entropyBits(options)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Password Generator</h1>
        <p className="text-sm text-muted-foreground">Create random passwords in your browser</p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4">
          <label className="flex flex-wrap items-center gap-3 text-sm">
            Length: <span className="w-8 font-mono">{options.length}</span>
            <input
              type="range"
              min={8}
              max={128}
              className="min-w-40 flex-1"
              value={options.length}
              onChange={(e) => update({ ...options, length: Number(e.target.value) })}
            />
          </label>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            {SETS.map(({ value, label }) => (
              <label key={value} className="flex items-center gap-1">
                <input type="checkbox" checked={options.sets.includes(value)} onChange={() => toggleSet(value)} />
                {label}
              </label>
            ))}
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={options.excludeAmbiguous}
                onChange={(e) => update({ ...options, excludeAmbiguous: e.target.checked })}
              />
              No look-alikes (I l 1 O 0 o)
            </label>
            <label className="flex items-center gap-2">
              How many
              <select
                className="rounded-md border bg-background px-2 py-1"
                value={count}
                onChange={(e) => update(options, Number(e.target.value))}
              >
                {[1, 5, 10, 25, 50].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base">Passwords</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {passwords.length > 0 && (
              <Badge variant={bits < 50 ? 'destructive' : 'secondary'}>{strengthLabel(bits)}: about {bits} bits</Badge>
            )}
            <Button size="sm" onClick={() => update(options)} disabled={!options.sets.length}>
              <RefreshCw className="h-4 w-4" />
              Regenerate
            </Button>
            <Button variant="outline" size="sm" onClick={() => copyText(passwords.join('\n'))} disabled={!passwords.length}>
              <Copy className="h-4 w-4" />
              Copy all
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {!passwords.length && <p className="text-sm text-muted-foreground">Choose at least one kind of character.</p>}
          <ul className="flex flex-col gap-1">
            {passwords.map((password, i) => (
              <li key={i} className="flex items-center gap-2 rounded-md border px-3 py-1">
                <code className="min-w-0 flex-1 break-all text-sm">{password}</code>
                <Button variant="ghost" size="sm" onClick={() => copyText(password)} aria-label={`Copy password ${i + 1}`}>
                  <Copy className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
