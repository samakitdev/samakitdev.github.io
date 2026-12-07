import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Download, RotateCcw, RotateCw, Trash2 } from 'lucide-react'
import { openPdf, type RenderablePdf } from '@/lib/pdfRender'
import { arrangePdf, baseName, loadPdf, type NamedFile } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, move, readFile, useJob } from './pdfShared'
import { ErrorText, ToolPage } from './shared'

interface Page {
  index: number
  rotation: number
}

export default function PdfOrganize() {
  const [file, setFile] = useState<NamedFile | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [thumbs, setThumbs] = useState<string[]>([])
  const [pdf, setPdf] = useState<RenderablePdf | null>(null)
  const { busy, error, run } = useJob()
  const total = useRef(0)

  // Draw the previews one at a time, so a long file stays usable meanwhile.
  useEffect(() => {
    if (!pdf) return
    let stopped = false
    void (async () => {
      for (let i = 0; i < pdf.pageCount && !stopped; i++) {
        try {
          const url = (await pdf.render(i, 0.3)).toDataURL('image/jpeg', 0.8)
          if (!stopped) setThumbs((list) => Object.assign([...list], { [i]: url }))
        } catch {
          // The page keeps its number without a preview.
        }
      }
    })()
    return () => {
      stopped = true
      pdf.close()
    }
  }, [pdf])

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    setPdf(null)
    setPages([])
    setThumbs([])
    const named = await readFile(picked)
    total.current = (await loadPdf(named)).getPageCount()
    const renderable = await openPdf(named.name, named.bytes)
    setFile(named)
    setPdf(renderable)
    setPages(Array.from({ length: total.current }, (_, index) => ({ index, rotation: 0 })))
  })

  const turn = (i: number, by: number) =>
    setPages((list) => list.map((p, at) => (at === i ? { ...p, rotation: (p.rotation + by + 360) % 360 } : p)))

  const small = 'h-8 w-8'
  return (
    <ToolPage title="Organize PDF" subtitle="Rotate, reorder and delete pages">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>
        {file ? `${file.name} · ${pages.length} of ${total.current} pages kept` : 'or drop here'}
      </FileDrop>
      <ErrorText>{error}</ErrorText>
      {file && (
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button disabled={busy || !pages.length} onClick={() => run(async () => downloadBytes(await arrangePdf(file, pages), `${baseName(file.name)}-organized.pdf`, 'application/pdf'))}>
            <Download className="h-4 w-4" />
            {busy ? 'Working…' : 'Download PDF'}
          </Button>
          <Button variant="outline" onClick={() => setPages((list) => list.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })))}>
            <RotateCw className="h-4 w-4" />
            Rotate all
          </Button>
          <Button variant="outline" onClick={() => setPages(Array.from({ length: total.current }, (_, index) => ({ index, rotation: 0 })))}>
            Reset
          </Button>
        </div>
      )}
      <ol className="grid flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3 md:min-h-0 md:overflow-auto">
        {pages.map((page, i) => (
          <li key={page.index} className="rounded-md border p-2">
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded bg-muted/40">
              {thumbs[page.index] ? (
                <img src={thumbs[page.index]} alt={`Page ${page.index + 1}`} className="max-h-full max-w-full bg-white transition-transform" style={{ transform: `rotate(${page.rotation}deg)` }} />
              ) : (
                <span className="text-sm text-muted-foreground">Page {page.index + 1}</span>
              )}
            </div>
            <p className="py-1 text-center text-xs text-muted-foreground">Page {page.index + 1}</p>
            <div className="flex justify-center">
              <Button variant="ghost" size="icon" className={small} aria-label={`Move page ${page.index + 1} earlier`} disabled={i === 0} onClick={() => setPages(move(pages, i, -1))}><ArrowLeft className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className={small} aria-label={`Rotate page ${page.index + 1} left`} onClick={() => turn(i, -90)}><RotateCcw className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className={small} aria-label={`Rotate page ${page.index + 1} right`} onClick={() => turn(i, 90)}><RotateCw className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className={small} aria-label={`Delete page ${page.index + 1}`} onClick={() => setPages(pages.filter((_, at) => at !== i))}><Trash2 className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className={small} aria-label={`Move page ${page.index + 1} later`} disabled={i === pages.length - 1} onClick={() => setPages(move(pages, i, 1))}><ArrowRight className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
      </ol>
    </ToolPage>
  )
}
