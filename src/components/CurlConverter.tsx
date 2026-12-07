import { useMemo, useState } from 'react'
import { attempt } from '@/utils/attempt'
import { languageWarnings, parseCurl, toFetch, toPython } from '@/utils/curl'
import { InputArea, OutputPane, Pane, Panes, Segmented, Toolbar, ToolPage } from './shared'

export default function CurlConverter() {
  const [input, setInput] = useState('')
  const [language, setLanguage] = useState<'fetch' | 'python'>('fetch')
  const { value, error } = useMemo(() => attempt(input, () => parseCurl(input)), [input])
  const code = value ? (language === 'fetch' ? toFetch(value) : toPython(value)) : ''
  const warnings = value ? languageWarnings(value, language) : []

  return (
    <ToolPage title="cURL Converter" subtitle="Turn a cURL command into JavaScript or Python">
      <Toolbar>
        <Segmented
          label="Language"
          value={language}
          onChange={setLanguage}
          options={[{ value: 'fetch', label: 'JavaScript (fetch)' }, { value: 'python', label: 'Python (requests)' }]}
        />
      </Toolbar>
      <Panes>
        <Pane title="cURL command">
          <InputArea label="cURL command" value={input} onChange={setInput} placeholder={"curl https://api.example.com/users \\\n  -H 'Accept: application/json'"} />
        </Pane>
        <OutputPane title="Code" value={code} error={error}>
          {warnings.length > 0 && (
            <ul className="shrink-0 list-disc pl-5 text-sm text-amber-700 dark:text-amber-400">
              {warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          )}
        </OutputPane>
      </Panes>
    </ToolPage>
  )
}
