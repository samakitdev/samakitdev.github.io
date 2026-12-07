import { useState } from 'react'
import { attempt } from '@/utils/attempt'
import { parseInBase } from '@/utils/numberBase'
import { ErrorText, fieldClass, Rows, Toolbar, ToolPage } from './shared'

const BASES = [{ base: 2, label: 'Binary' }, { base: 8, label: 'Octal' }, { base: 10, label: 'Decimal' }, { base: 16, label: 'Hexadecimal' }, { base: 36, label: 'Base 36' }]

export default function NumberBaseConverter() {
  const [input, setInput] = useState('')
  const [base, setBase] = useState(10)
  const { value, error } = attempt(input, () => parseInBase(input, base))

  return (
    <ToolPage title="Number Base Converter" subtitle="Convert whole numbers between binary, octal, decimal and hexadecimal">
      <Toolbar>
        <label className="flex items-center gap-2 text-sm">
          From
          <select className={fieldClass} value={base} onChange={(e) => setBase(Number(e.target.value))}>
            {Array.from({ length: 35 }, (_, i) => i + 2).map((b) => (
              <option key={b} value={b}>{BASES.find((x) => x.base === b)?.label ?? `Base ${b}`}</option>
            ))}
          </select>
        </label>
        <input
          aria-label="Number"
          className={`${fieldClass} min-w-0 flex-1 font-mono`}
          placeholder={base === 16 ? 'ff' : base === 2 ? '1010' : '255'}
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </Toolbar>
      <ErrorText>{error}</ErrorText>
      {value !== undefined && (
        <Rows rows={BASES.map(({ base: to, label }) => ({ label, value: value.toString(to) }))} />
      )}
    </ToolPage>
  )
}
