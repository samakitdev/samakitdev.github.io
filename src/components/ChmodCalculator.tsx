import { useState } from 'react'
import { parseOctal, parseSymbolic, toOctal, toSymbolic } from '@/utils/chmod'
import { ErrorText, fieldClass, Rows, ToolPage } from './shared'

const WHO = [{ label: 'Owner', shift: 6 }, { label: 'Group', shift: 3 }, { label: 'Others', shift: 0 }]
const PERMISSIONS = [{ label: 'Read', bit: 4 }, { label: 'Write', bit: 2 }, { label: 'Execute', bit: 1 }]
const SPECIAL = [{ label: 'Set user ID', bit: 0o4000 }, { label: 'Set group ID', bit: 0o2000 }, { label: 'Sticky', bit: 0o1000 }]

export default function ChmodCalculator() {
  const [mode, setMode] = useState(0o755)
  // What is being typed in one of the two fields, while it differs from the mode.
  const [draft, setDraft] = useState<{ field: 'octal' | 'symbolic'; text: string; error?: string } | null>(null)

  const type = (field: 'octal' | 'symbolic', text: string) => {
    try {
      setMode((field === 'octal' ? parseOctal : parseSymbolic)(text))
      setDraft({ field, text })
    } catch (e) {
      setDraft({ field, text, error: (e as Error).message })
    }
  }
  const toggle = (bit: number) => {
    setMode(mode ^ bit)
    setDraft(null)
  }
  const box = (label: string, bit: number) => (
    <input type="checkbox" aria-label={label} className="h-4 w-4" checked={Boolean(mode & bit)} onChange={() => toggle(bit)} />
  )

  return (
    <ToolPage title="chmod Calculator" subtitle="Work out Unix file permissions">
      <div className="shrink-0 overflow-x-auto">
        <table className="text-sm">
          <thead>
            <tr>
              <td />
              {PERMISSIONS.map((p) => <th key={p.label} className="px-3 py-1 font-medium">{p.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {WHO.map((who) => (
              <tr key={who.label}>
                <th className="pr-3 py-1 text-left font-medium">{who.label}</th>
                {PERMISSIONS.map((p) => (
                  <td key={p.label} className="text-center">{box(`${who.label} ${p.label}`, p.bit << who.shift)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex shrink-0 flex-wrap gap-4 text-sm">
        {SPECIAL.map((s) => <label key={s.label} className="flex items-center gap-2">{box(s.label, s.bit)}{s.label}</label>)}
      </div>
      <div className="flex shrink-0 flex-wrap gap-4 text-sm">
        {(['octal', 'symbolic'] as const).map((field) => (
          <label key={field} className="flex items-center gap-2">
            {field === 'octal' ? 'Octal' : 'Symbolic'}
            <input
              className={`${fieldClass} w-36 font-mono`}
              spellCheck={false}
              value={draft?.field === field ? draft.text : field === 'octal' ? toOctal(mode) : toSymbolic(mode)}
              onChange={(e) => type(field, e.target.value)}
              onBlur={() => setDraft(null)}
            />
          </label>
        ))}
      </div>
      <ErrorText>{draft?.error}</ErrorText>
      <Rows rows={[{ label: 'Command', value: `chmod ${toOctal(mode)} filename` }, { label: 'As ls shows it', value: `-${toSymbolic(mode)}` }]} />
    </ToolPage>
  )
}
