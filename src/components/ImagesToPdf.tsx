import { useState } from 'react'
import { ArrowLeft, ArrowRight, Download, X } from 'lucide-react'
import { canvasBytes } from '@/lib/pdfRender'
import { imagesToPdf, PAGE_SIZES, type PageSize } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, move, useJob } from './pdfShared'
import { ErrorText, fieldClass, ToolPage } from './shared'

interface Item {
  id: number
  name: string
  file: File
  thumb: string
}
let nextId = 0

/** Draws an image onto a canvas, upright according to its EXIF data. */
async function draw(file: File, maxSide = Infinity): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (e) {
    throw new Error(`${file.name} is not an image this browser can read.`, { cause: e })
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

export default function ImagesToPdf() {
  const [items, setItems] = useState<Item[]>([])
  const [pageSize, setPageSize] = useState<PageSize>('a4')
  const [margin, setMargin] = useState(0)
  const { busy, error, run } = useJob()

  const add = (files: File[]) => run(async () => {
    const failures: string[] = []
    for (const file of files) {
      try {
        const thumb = (await draw(file, 240)).toDataURL()
        setItems((list) => [...list, { id: nextId++, name: file.name, file, thumb }])
      } catch (e) {
        failures.push((e as Error).message)
      }
    }
    if (failures.length) throw new Error(failures.join(' '))
  })

  const create = () => run(async () => {
    const images = []
    for (const { file } of items) {
      // Photos stay JPEG; everything else becomes PNG, which keeps transparency.
      const jpg = file.type === 'image/jpeg'
      images.push({ type: jpg ? ('jpg' as const) : ('png' as const), bytes: await canvasBytes(await draw(file), jpg ? 'image/jpeg' : 'image/png') })
    }
    downloadBytes(await imagesToPdf(images, pageSize, margin), 'images.pdf', 'application/pdf')
  })

  return (
    <ToolPage title="Images to PDF" subtitle="Make a PDF from JPG, PNG and other images">
      <FileDrop accept="image/*" multiple label="Add images" onFiles={add} />
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <select aria-label="Page size" className={fieldClass} value={pageSize} onChange={(e) => setPageSize(e.target.value as PageSize)}>
          {Object.entries(PAGE_SIZES).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Margin" className={fieldClass} value={margin} onChange={(e) => setMargin(Number(e.target.value))}>
          <option value={0}>No margin</option>
          <option value={18}>Small margin</option>
          <option value={54}>Large margin</option>
        </select>
        <Button disabled={busy || !items.length} onClick={create}>
          <Download className="h-4 w-4" />
          {busy ? 'Working…' : 'Create PDF'}
        </Button>
      </div>
      <ErrorText>{error}</ErrorText>
      <ol className="grid flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3 md:min-h-0 md:overflow-auto">
        {items.map((item, i) => (
          <li key={item.id} className="rounded-md border p-2">
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded bg-muted/40">
              <img src={item.thumb} alt={item.name} className="max-h-full max-w-full" />
            </div>
            <p className="truncate py-1 text-center text-xs text-muted-foreground" title={item.name}>{i + 1}. {item.name}</p>
            <div className="flex justify-center">
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move ${item.name} earlier`} disabled={i === 0} onClick={() => setItems(move(items, i, -1))}><ArrowLeft className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Remove ${item.name}`} onClick={() => setItems(items.filter((x) => x.id !== item.id))}><X className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move ${item.name} later`} disabled={i === items.length - 1} onClick={() => setItems(move(items, i, 1))}><ArrowRight className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
      </ol>
    </ToolPage>
  )
}
