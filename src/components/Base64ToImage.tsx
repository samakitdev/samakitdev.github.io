import { useMemo, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { downloadBlob } from '@/lib/files'
import { base64ToBytes } from '@/utils/base64'
import { extensionFor, parseImageBase64 } from '@/utils/base64Image'
import { formatBytes } from '@/utils/formatBytes'
import { Button } from './ui/button'
import { ErrorText, InputArea, Pane, Panes, ToolPage, UploadButton } from './shared'

export default function Base64ToImage() {
  const [input, setInput] = useState('')
  const image = useMemo(() => parseImageBase64(input), [input])
  // Which image the browser could or could not draw, so a new input starts afresh.
  const [drawn, setDrawn] = useState<{ url: string; size?: string } | null>(null)
  const current = drawn && drawn.url === image?.dataUrl ? drawn : null
  const broken = !!current && !current.size

  const error = input.trim() && !image
    ? 'This is not Base64 for a recognised image.'
    : broken ? 'The data starts like an image but cannot be shown. It may be cut off.' : null

  const download = () => {
    if (!image) return
    const bytes = base64ToBytes(image.dataUrl.slice(image.dataUrl.indexOf(',') + 1))
    downloadBlob(new Blob([bytes], { type: image.mime }), `image.${extensionFor(image.mime)}`)
  }

  return (
    <ToolPage title="Base64 to Image" subtitle="Paste a Base64 string to see the picture and save it as a file">
      <Panes>
        <Pane
          title="Base64"
          actions={
            <>
              <UploadButton accept=".txt,text/plain" onFile={async (file) => setInput(await file.text())} />
              <Button variant="outline" size="sm" onClick={() => setInput('')} disabled={!input}>
                <Trash2 className="h-4 w-4" />
                Clear
              </Button>
            </>
          }
        >
          <InputArea label="Base64 of an image" value={input} onChange={setInput} placeholder="Paste a data URL or Base64 string" />
          <ErrorText>{error}</ErrorText>
        </Pane>
        <Pane
          title="Image"
          actions={
            <Button variant="outline" size="sm" onClick={download} disabled={!image || broken}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          }
        >
          {image && !broken && (
            <>
              <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border bg-muted/30 p-3">
                <img
                  key={image.dataUrl}
                  src={image.dataUrl}
                  alt="Decoded from your Base64"
                  className="max-h-full max-w-full object-contain"
                  onLoad={(e) => setDrawn({ url: image.dataUrl, size: `${e.currentTarget.naturalWidth} × ${e.currentTarget.naturalHeight}` })}
                  onError={() => setDrawn({ url: image.dataUrl })}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                {extensionFor(image.mime).toUpperCase()} · {formatBytes(image.bytes)}
                {current?.size && ` · ${current.size}`}
              </p>
            </>
          )}
        </Pane>
      </Panes>
    </ToolPage>
  )
}
