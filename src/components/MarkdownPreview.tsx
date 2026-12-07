import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Copy, Download, FileUp } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { downloadText, takeFile } from '@/lib/files'
import { markdownDocument, renderMarkdown } from '@/utils/markdown'
import { setMarkdownInput } from '@/store/slices/markdownInputSlice'
import type { RootState } from '@/store'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'

export default function MarkdownPreview() {
  const dispatch = useDispatch()
  const persisted = useSelector((state: RootState) => state.markdownInput.text)
  const [input, setInput] = useState(persisted)
  const [name, setName] = useState('document')
  const fileRef = useRef<HTMLInputElement>(null)

  // Keeps typing responsive while a long document renders.
  const deferred = useDeferredValue(input)
  const html = useMemo(() => renderMarkdown(deferred), [deferred])

  const update = (text: string) => {
    setInput(text)
    dispatch(setMarkdownInput(text))
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = takeFile(e)
    if (!file) return
    setName(file.name.replace(/\.(md|markdown|txt)$/i, ''))
    update(await file.text())
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Markdown Preview</h1>
        <p className="text-sm text-muted-foreground">Write Markdown and see it rendered as you type</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Markdown</CardTitle>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <FileUp className="h-4 w-4" />
              Upload
            </Button>
            <input ref={fileRef} type="file" accept=".md,.markdown,.txt" onChange={handleFileUpload} className="hidden" />
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <Textarea
              aria-label="Markdown input"
              placeholder={'# Heading\n\nSome **bold** text and a [link](https://example.com).'}
              className="h-full w-full resize-none font-mono text-sm"
              value={input}
              onChange={(e) => update(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Preview</CardTitle>
            {input.trim() && (
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => copyText(renderMarkdown(input))}>
                  <Copy className="h-4 w-4" />
                  Copy HTML
                </Button>
                <Button variant="outline" size="sm" onClick={() => downloadText(markdownDocument(input, name), `${name}.html`, 'text/html')}>
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <div className="h-full w-full overflow-auto rounded-md border bg-muted/30 p-4">
              {input.trim() ? (
                <div className="markdown-body text-sm" dangerouslySetInnerHTML={{ __html: html }} />
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                  The preview appears here
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
