import { useMemo, useState } from 'react'
import { attempt } from '@/utils/attempt'
import { validateJson } from '@/utils/jsonSchema'
import { Badge } from './ui/badge'
import { ErrorText, InputArea, Pane, Panes, ToolPage, UploadButton } from './shared'

export default function JsonSchemaValidator() {
  const [document, setDocument] = useState('')
  const [schema, setSchema] = useState('')
  const { value, error } = useMemo(
    () => attempt(document.trim() && schema.trim() ? 'both' : '', () => validateJson(document, schema)),
    [document, schema],
  )

  return (
    <ToolPage title="JSON Schema Validator" subtitle="Check a JSON document against a schema">
      <Panes>
        <Pane title="Schema" actions={<UploadButton accept=".json" onFile={async (f) => setSchema(await f.text())} />}>
          <InputArea label="Schema" value={schema} onChange={setSchema} placeholder='{"type": "object", "required": ["id"]}' />
        </Pane>
        <Pane title="Document" actions={<UploadButton accept=".json" onFile={async (f) => setDocument(await f.text())} />}>
          <InputArea label="Document" value={document} onChange={setDocument} placeholder='{"id": 1}' />
        </Pane>
      </Panes>
      <div aria-live="polite" className="max-h-48 shrink-0 overflow-auto rounded-md border p-3 text-sm">
        <ErrorText>{error}</ErrorText>
        {!value && !error && <p className="text-muted-foreground">Enter a schema and a document to check them</p>}
        {value && (
          <>
            <Badge variant={value.valid ? 'secondary' : 'destructive'}>
              {value.valid ? 'Valid' : `${value.errors.length} ${value.errors.length === 1 ? 'problem' : 'problems'}`}
            </Badge>
            <span className="ml-2 text-muted-foreground">draft {value.draft}</span>
            <ul className="mt-2 space-y-1">
              {value.errors.map((e, i) => (
                <li key={i} className="break-words"><code className="font-mono">{e.path}</code>: {e.message}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </ToolPage>
  )
}
