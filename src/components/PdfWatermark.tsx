import { useCallback, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { usePdfPreview } from '@/hooks/usePdfPreview'
import { canvasBytes } from '@/lib/pdfRender'
import { fileCanvas, textCanvas } from '@/lib/stampCanvas'
import { baseName, loadPdf, parseRanges, type NamedFile } from '@/utils/pdf'
import { addWatermark } from '@/utils/pdfStamp'
import { Button } from './ui/button'
import PagePreview from './PagePreview'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage, UploadButton } from './shared'

export default function PdfWatermark() {
  const [file, setFile] = useState<(NamedFile & { pages: number }) | null>(null)
  const [page, setPage] = useState(0)
  const [kind, setKind] = useState<'text' | 'image'>('text')
  const [text, setText] = useState('DRAFT')
  const [color, setColor] = useState('#c00000')
  const [picture, setPicture] = useState<File | null>(null)
  const [width, setWidth] = useState(0.6)
  const [opacity, setOpacity] = useState(0.25)
  const [angle, setAngle] = useState(45)
  const [tile, setTile] = useState(false)
  const [ranges, setRanges] = useState('')
  const [mark, setMark] = useState<Uint8Array | null>(null)
  const { error: openError, run } = useJob()

  // The mark is drawn by the browser, so any language and any image format work.
  useEffect(() => {
    let stale = false
    void (async () => {
      const canvas = kind === 'text'
        ? textCanvas(text.trim(), 'bold', 'sans-serif', color)
        : picture && (await fileCanvas(picture))
      const png = canvas ? await canvasBytes(canvas, 'image/png') : null
      if (!stale) setMark(png)
    })().catch(() => !stale && setMark(null))
    return () => { stale = true }
  }, [kind, text, color, picture])

  const build = useCallback(async () => {
    const pages = ranges.trim() ? parseRanges(ranges, file!.pages).flat() : undefined
    return addWatermark(file!, mark!, { width, opacity, angle, tile, pages: pages && [...new Set(pages)] })
  }, [file, mark, width, opacity, angle, tile, ranges])
  const { image, bytes, error } = usePdfPreview(file && mark ? build : null, page)

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    setPage(0)
    const named = await readFile(picked)
    setFile({ ...named, pages: (await loadPdf(named)).getPageCount() })
  })

  const slider = (label: string, value: number, min: number, max: number, step: number, set: (n: number) => void, shown: string) => (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
      <span className="w-10 text-muted-foreground">{shown}</span>
    </label>
  )

  return (
    <ToolPage title="Watermark PDF" subtitle="Stamp text or a logo across your pages">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Segmented label="Watermark type" value={kind} onChange={setKind} options={[{ value: 'text', label: 'Text' }, { value: 'image', label: 'Image' }]} />
        {kind === 'text' ? (
          <>
            <input aria-label="Watermark text" className={`${fieldClass} w-52`} value={text} maxLength={80} onChange={(e) => setText(e.target.value)} />
            <input type="color" aria-label="Text colour" className="h-9 w-12 rounded-md border bg-background p-1" value={color} onChange={(e) => setColor(e.target.value)} />
          </>
        ) : (
          <>
            <UploadButton accept="image/*" onFile={setPicture} />
            <span className="text-sm text-muted-foreground">{picture?.name ?? 'No image chosen'}</span>
          </>
        )}
        <input aria-label="Pages" className={`${fieldClass} w-40 font-mono`} placeholder="All pages, or 1-3" value={ranges} onChange={(e) => setRanges(e.target.value)} />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-4">
        {slider('Size', width, 0.1, 1, 0.05, setWidth, `${Math.round(width * 100)}%`)}
        {slider('Opacity', opacity, 0.05, 1, 0.05, setOpacity, `${Math.round(opacity * 100)}%`)}
        {slider('Angle', angle, -90, 90, 5, setAngle, `${angle}°`)}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={tile} onChange={(e) => { setTile(e.target.checked); if (e.target.checked) setWidth(0.25) }} />
          Repeat across the page
        </label>
        <Button disabled={!bytes} onClick={() => downloadBytes(bytes!, `${baseName(file!.name)}-watermarked.pdf`, 'application/pdf')}>
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
      </div>
      <ErrorText>{openError ?? error}</ErrorText>
      <PagePreview className="flex-1" url={image?.url} page={page} pageCount={image?.pageCount ?? 0} onPage={setPage} />
    </ToolPage>
  )
}
