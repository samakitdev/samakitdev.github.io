import { useMemo, useState } from 'react'
import type { SqlLanguage } from 'sql-formatter'
import { attempt } from '@/utils/attempt'
import { formatSql, SQL_DIALECTS, type KeywordCase } from '@/utils/sql'
import { fieldClass, InputArea, OutputPane, Pane, Panes, Toolbar, ToolPage, UploadButton } from './shared'

export default function SqlFormatter() {
  const [input, setInput] = useState('')
  const [dialect, setDialect] = useState<SqlLanguage>('sql')
  const [keywords, setKeywords] = useState<KeywordCase>('upper')
  const [indent, setIndent] = useState(2)
  const { value = '', error } = useMemo(
    () => attempt(input, () => formatSql(input, dialect, keywords, indent)),
    [input, dialect, keywords, indent],
  )

  return (
    <ToolPage title="SQL Formatter" subtitle="Tidy up long queries">
      <Toolbar>
        <select aria-label="Dialect" className={fieldClass} value={dialect} onChange={(e) => setDialect(e.target.value as SqlLanguage)}>
          {SQL_DIALECTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
        <select aria-label="Keyword case" className={fieldClass} value={keywords} onChange={(e) => setKeywords(e.target.value as KeywordCase)}>
          <option value="upper">UPPERCASE keywords</option>
          <option value="lower">lowercase keywords</option>
          <option value="preserve">Keep keyword case</option>
        </select>
        <select aria-label="Indent" className={fieldClass} value={indent} onChange={(e) => setIndent(Number(e.target.value))}>
          <option value={2}>2 spaces</option>
          <option value={4}>4 spaces</option>
        </select>
      </Toolbar>
      <Panes>
        <Pane title="SQL" actions={<UploadButton accept=".sql,.txt" onFile={async (f) => setInput(await f.text())} />}>
          <InputArea label="SQL" value={input} onChange={setInput} placeholder="select id, name from users where active = 1 order by name" />
        </Pane>
        <OutputPane title="Formatted" value={value} error={error} fileName="query.sql" />
      </Panes>
    </ToolPage>
  )
}
