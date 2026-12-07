import { useState } from 'react'
import { Download } from 'lucide-react'
import { downloadText } from '@/lib/files'
import { base64Snippets } from '@/utils/base64Image'
import { formatBytes } from '@/utils/formatBytes'
import { Button } from './ui/button'
import { FileDrop, useJob } from './pdfShared'
import { CopyButton, ErrorText, OutputPane, Pane, Panes, Segmented, ToolPage } from './shared'

/** Longer text makes the text box slow; Copy and Download still give all of it. */
const SHOWN_CHARS = 100_000

const readDataUrl = (file: File) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result as string)
    reader.onerror = () => fail(new Error(`${file.name} could not be read`))
    reader.readAsDataURL(file)
  })

export default function ImageToBase64() {
  const [image, setImage] = useState<{ name: string; size: number; dataUrl: string } | null>(null)
  const [kind, setKind] = useState('data-url')
  const { error, run } = useJob()

  const open = ([file]: File[]) => run(async () => {
    setImage(null)
    if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image`)
    setImage({ name: file.name, size: file.size, dataUrl: await readDataUrl(file) })
  })

  const snippets = image ? base64Snippets(image.dataUrl) : []
  const value = snippets.find((s) => s.id === kind)?.value ?? ''
  const long = value.length > SHOWN_CHARS

  return (
    <ToolPage title="Image to Base64" subtitle="Turn a picture into a Base64 string, data URL, HTML or CSS">
      <FileDrop accept="image/*" label="Choose image" onFiles={open}>
        {image ? `${image.name} · ${formatBytes(image.size)} → ${value.length.toLocaleString()} characters` : 'or drop it here'}
      </FileDrop>
      <ErrorText>{error}</ErrorText>
      <Panes>
        <Pane title="Preview">
          {image && (
            <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border bg-muted/30 p-3">
              <img src={image.dataUrl} alt={image.name} className="max-h-full max-w-full object-contain" />
            </div>
          )}
        </Pane>
        {long ? (
          <Pane
            title="Base64"
            actions={
              <>
                <CopyButton text={value} label="Copy all" />
                <Button variant="outline" size="sm" onClick={() => downloadText(value, `${image!.name}.txt`)}>
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </>
            }
          >
            <p className="break-all font-mono text-sm text-muted-foreground">{value.slice(0, 600)}…</p>
            <p className="text-sm">Only the start is shown. Copy and Download give the whole string.</p>
          </Pane>
        ) : (
          <OutputPane title="Base64" value={value} fileName={image ? `${image.name}.txt` : undefined} />
        )}
      </Panes>
      {image && (
        <div className="shrink-0">
          <Segmented label="Output form" options={snippets.map((s) => ({ value: s.id, label: s.label }))} value={kind} onChange={setKind} />
        </div>
      )}
    </ToolPage>
  )
}
