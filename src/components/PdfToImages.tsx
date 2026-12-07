import { useState } from 'react'
import { Download } from 'lucide-react'
import { canvasBytes, openPdf } from '@/lib/pdfRender'
import { baseName, parseRanges, zipFiles, type NamedFile } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage } from './shared'

interface Result extends NamedFile {
  thumb: string
}

function thumbnail(source: HTMLCanvasElement): string {
  const scale = Math.min(1, 240 / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(source.width * scale))
  canvas.height = Math.max(1, Math.round(source.height * scale))
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

export default function PdfToImages() {
  const [file, setFile] = useState<NamedFile | null>(null)
  const [format, setFormat] = useState<'png' | 'jpg'>('png')
  const [dpi, setDpi] = useState(150)
  const [ranges, setRanges] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [progress, setProgress] = useState('')
  const { busy, error, run } = useJob()
  const type = format === 'png' ? 'image/png' : 'image/jpeg'

  const open = ([picked]: File[]) => run(async () => {
    setResults([])
    setFile(await readFile(picked))
  })

  const convert = () => run(async () => {
    if (!file) return
    setResults([])
    const pdf = await openPdf(file.name, file.bytes)
    try {
      const pages = ranges.trim() ? parseRanges(ranges, pdf.pageCount).flat() : [...Array(pdf.pageCount).keys()]
      const digits = String(pdf.pageCount).length
      for (const [done, index] of [...new Set(pages)].entries()) {
        setProgress(`Page ${done + 1} of ${new Set(pages).size}…`)
        const canvas = await pdf.render(index, dpi / 72)
        const result = {
          name: `${baseName(file.name)}-page-${String(index + 1).padStart(digits, '0')}.${format}`,
          bytes: await canvasBytes(canvas, type),
          thumb: thumbnail(canvas),
        }
        setResults((list) => [...list, result])
      }
    } finally {
      setProgress('')
      pdf.close()
    }
  })

  return (
    <ToolPage title="PDF to Images" subtitle="Save PDF pages as PNG or JPG">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Segmented label="Image format" value={format} onChange={setFormat} options={[{ value: 'png', label: 'PNG' }, { value: 'jpg', label: 'JPG' }]} />
        <select aria-label="Resolution" className={fieldClass} value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
          <option value={72}>72 DPI (screen)</option>
          <option value={150}>150 DPI</option>
          <option value={300}>300 DPI (print)</option>
        </select>
        <input aria-label="Pages" className={`${fieldClass} w-44 font-mono`} placeholder="All pages, or 1-3" value={ranges} onChange={(e) => setRanges(e.target.value)} />
        <Button disabled={busy || !file} onClick={convert}>{busy ? progress || 'Working…' : 'Convert'}</Button>
        {results.length > 1 && !busy && (
          <Button variant="outline" onClick={() => downloadBytes(zipFiles(results), `${baseName(file!.name)}-images.zip`, 'application/zip')}>
            <Download className="h-4 w-4" />
            Download all (ZIP)
          </Button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
      <ol className="grid flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3 md:min-h-0 md:overflow-auto">
        {results.map((result) => (
          <li key={result.name} className="rounded-md border p-2">
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded bg-muted/40">
              <img src={result.thumb} alt={result.name} className="max-h-full max-w-full" />
            </div>
            <Button variant="ghost" size="sm" className="mt-1 w-full" onClick={() => downloadBytes(result.bytes, result.name, result.name.endsWith('png') ? 'image/png' : 'image/jpeg')}>
              <Download className="h-4 w-4" />
              <span className="truncate">{result.name}</span>
            </Button>
          </li>
        ))}
      </ol>
    </ToolPage>
  )
}
