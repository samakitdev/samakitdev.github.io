import { useMemo, useState } from 'react'
import { convertCases } from '@/utils/caseConvert'
import { CopyButton, InputArea, Pane, Panes, ToolPage } from './shared'

export default function CaseConverter() {
  const [input, setInput] = useState('')
  const results = useMemo(() => convertCases(input), [input])

  return (
    <ToolPage title="Case Converter" subtitle="Rename text as camelCase, snake_case, kebab-case and more">
      <Panes>
        <Pane title="Text">
          <InputArea label="Text" value={input} onChange={setInput} placeholder={'user account id\none name per line'} />
        </Pane>
        <Pane title="Results">
          <div className="flex-1 min-h-0 overflow-auto">
            {input.trim() ? (
              results.map(({ label, value }) => (
                <div key={label} className="mb-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">{label}</span>
                    <CopyButton text={value} />
                  </div>
                  <pre className="whitespace-pre-wrap break-all rounded-md border bg-muted/30 p-2 font-mono text-sm">{value}</pre>
                </div>
              ))
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-muted-foreground">Type something to convert it</p>
            )}
          </div>
        </Pane>
      </Panes>
    </ToolPage>
  )
}
