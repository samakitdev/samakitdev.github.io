import { useMemo, useState } from 'react'
import { decodeEntities, encodeEntities, type EntityMode } from '@/utils/htmlEntities'
import { InputArea, OutputPane, Pane, Panes, Segmented, Toolbar, ToolPage } from './shared'

export default function HtmlEntityTool() {
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode')
  const [mode, setMode] = useState<EntityMode>('special')
  const [input, setInput] = useState('')
  const output = useMemo(
    () => (direction === 'encode' ? encodeEntities(input, mode) : decodeEntities(input)),
    [direction, mode, input],
  )

  return (
    <ToolPage title="HTML Entity Encoder / Decoder" subtitle="Turn characters into HTML entities and back">
      <Toolbar>
        <Segmented
          label="Direction"
          value={direction}
          onChange={setDirection}
          options={[{ value: 'encode', label: 'Encode' }, { value: 'decode', label: 'Decode' }]}
        />
        {direction === 'encode' && (
          <Segmented
            label="What to encode"
            value={mode}
            onChange={setMode}
            options={[{ value: 'special', label: '& < > " \' only' }, { value: 'nonAscii', label: 'Also non-ASCII' }]}
          />
        )}
      </Toolbar>
      <Panes>
        <Pane title="Input">
          <InputArea label="Input" value={input} onChange={setInput} placeholder={direction === 'encode' ? '<p>Fish & chips</p>' : '&lt;p&gt;Fish &amp; chips&lt;/p&gt;'} />
        </Pane>
        <OutputPane value={output} />
      </Panes>
    </ToolPage>
  )
}
