import { useState } from 'react'
import { attempt } from '@/utils/attempt'
import { parseColor, toHex, toHsl, toRgb } from '@/utils/color'
import { ErrorText, fieldClass, Rows, Toolbar, ToolPage } from './shared'

export default function ColorConverter() {
  const [input, setInput] = useState('#3b82f6')
  const { value, error } = attempt(input, () => parseColor(input))

  return (
    <ToolPage title="Color Converter" subtitle="Convert colours between HEX, RGB and HSL">
      <Toolbar>
        <input
          type="color"
          aria-label="Pick a colour"
          className="h-9 w-12 cursor-pointer rounded-md border bg-background p-1"
          value={value ? toHex({ ...value, a: 1 }) : '#000000'}
          onChange={(e) => setInput(e.target.value)}
        />
        <input
          aria-label="Colour"
          className={`${fieldClass} min-w-0 flex-1 font-mono`}
          placeholder="#3b82f6, rgb(59, 130, 246) or hsl(217, 91%, 60%)"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </Toolbar>
      <ErrorText>{error}</ErrorText>
      {value && (
        <>
          {/* The checks behind the swatch show transparency. */}
          <div className="shrink-0 rounded-md border bg-[repeating-conic-gradient(#ccc_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
            <div role="img" aria-label="Colour swatch" className="h-32 rounded-md" style={{ backgroundColor: toRgb(value) }} />
          </div>
          <Rows rows={[{ label: 'HEX', value: toHex(value) }, { label: 'RGB', value: toRgb(value) }, { label: 'HSL', value: toHsl(value) }]} />
        </>
      )}
    </ToolPage>
  )
}
