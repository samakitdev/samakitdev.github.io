import { useMemo, useState } from 'react'
import { attempt } from '@/utils/attempt'
import { jsonToTypeScript } from '@/utils/jsonToTs'
import { fieldClass, InputArea, OutputPane, Pane, Panes, Toolbar, ToolPage, UploadButton } from './shared'

export default function JsonToTypeScript() {
  const [input, setInput] = useState('')
  const [name, setName] = useState('Root')
  const { value = '', error } = useMemo(() => attempt(input, () => jsonToTypeScript(input, name)), [input, name])

  return (
    <ToolPage title="JSON to TypeScript" subtitle="Generate TypeScript types from a sample of JSON">
      <Toolbar>
        <label className="flex items-center gap-2 text-sm">
          Type name
          <input className={fieldClass} spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
      </Toolbar>
      <Panes>
        <Pane title="JSON" actions={<UploadButton accept=".json" onFile={async (f) => setInput(await f.text())} />}>
          <InputArea label="JSON" value={input} onChange={setInput} placeholder='{"id": 1, "name": "Ada"}' />
        </Pane>
        <OutputPane title="TypeScript" value={value} error={error} fileName="types.ts" />
      </Panes>
    </ToolPage>
  )
}
