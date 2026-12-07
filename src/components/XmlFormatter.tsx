import { useMemo, useState } from 'react'
import { attempt } from '@/utils/attempt'
import { formatXml, minifyXml } from '@/utils/xml'
import { InputArea, OutputPane, Pane, Panes, Segmented, Toolbar, ToolPage, UploadButton } from './shared'

/** The browser's parser also catches bad attributes and unknown entities. */
function check(xml: string) {
  const error = new DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror')
  if (!error) return
  const detail = error.querySelector('div')?.textContent ?? error.textContent ?? ''
  throw new Error(detail.trim().split('\n')[0])
}

export default function XmlFormatter() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'format' | 'minify'>('format')
  const { value = '', error } = useMemo(
    () => attempt(input, () => {
      const source = input.trim()
      const result = mode === 'format' ? formatXml(source) : minifyXml(source)
      check(source)
      return result
    }),
    [input, mode],
  )

  return (
    <ToolPage title="XML Formatter" subtitle="Format, minify and check XML">
      <Toolbar>
        <Segmented
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[{ value: 'format', label: 'Format' }, { value: 'minify', label: 'Minify' }]}
        />
      </Toolbar>
      <Panes>
        <Pane title="XML" actions={<UploadButton accept=".xml,.svg,.txt" onFile={async (f) => setInput(await f.text())} />}>
          <InputArea label="XML" value={input} onChange={setInput} placeholder='<note><to>Ada</to></note>' />
        </Pane>
        <OutputPane value={value} error={error} fileName="document.xml" />
      </Panes>
    </ToolPage>
  )
}
