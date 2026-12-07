import { useEffect, useRef, useState } from 'react'
import { Download, Plus, X } from 'lucide-react'
import '@fontsource/dancing-script/600.css'
import { canvasBytes, openPdf, type RenderablePdf } from '@/lib/pdfRender'
import { fileCanvas, textCanvas } from '@/lib/stampCanvas'
import { cn } from '@/lib/utils'
import { baseName, loadPdf, type NamedFile } from '@/utils/pdf'
import { placeImage, type Placement } from '@/utils/pdfStamp'
import { Button } from './ui/button'
import PagePreview from './PagePreview'
import SignaturePad from './SignaturePad'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage, UploadButton } from './shared'

type Mode = 'draw' | 'type' | 'upload'
type Spot = Placement & { id: number }
let nextId = 0

const INKS = [{ value: '#111111', label: 'Black' }, { value: '#1d4ed8', label: 'Blue' }]
const SCRIPT = '"Dancing Script", cursive'

/** A canvas does not wait for web fonts, so load ours before drawing with it. */
async function typedSignature(text: string, color: string) {
  await document.fonts.load(`600 160px ${SCRIPT}`, text)
  return textCanvas(text, '600', SCRIPT, color)
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max))

export default function PdfSign() {
  const [file, setFile] = useState<NamedFile | null>(null)
  const [pdf, setPdf] = useState<RenderablePdf | null>(null)
  const [page, setPage] = useState(0)
  const [pageUrl, setPageUrl] = useState<string>()
  const [mode, setMode] = useState<Mode>('draw')
  const [ink, setInk] = useState(INKS[0].value)
  const [name, setName] = useState('')
  const [picture, setPicture] = useState<File | null>(null)
  const [removeWhite, setRemoveWhite] = useState(true)
  const [drawn, setDrawn] = useState<HTMLCanvasElement | null>(null)
  const [signature, setSignature] = useState<HTMLCanvasElement | null>(null)
  const [spots, setSpots] = useState<Spot[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const grab = useRef<{ x: number; y: number } | null>(null)
  const sizing = useRef(false)
  const { busy, error, run } = useJob()

  // The signature in use, from whichever way of making it is open.
  useEffect(() => {
    let stale = false
    void (async () => {
      const result = mode === 'draw' ? drawn
        : mode === 'type' ? await typedSignature(name.trim(), ink)
        : picture && (await fileCanvas(picture, removeWhite))
      if (!stale) setSignature(result)
    })().catch(() => !stale && setSignature(null))
    return () => { stale = true }
  }, [mode, drawn, name, ink, picture, removeWhite])
  const signatureUrl = signature?.toDataURL()

  useEffect(() => {
    if (!pdf) return
    let stale = false
    pdf.render(page, 1.5).then(
      (canvas) => !stale && setPageUrl(canvas.toDataURL()),
      () => !stale && setPageUrl(undefined),
    )
    return () => { stale = true }
  }, [pdf, page])
  useEffect(() => () => pdf?.close(), [pdf])

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    setPdf(null)
    setPageUrl(undefined)
    setSpots([])
    setPage(0)
    const named = await readFile(picked)
    await loadPdf(named)
    setPdf(await openPdf(named.name, named.bytes))
    setFile(named)
  })

  const onPage = spots.filter((s) => s.page === page)

  const add = (x: number, y: number) => {
    const spot = { id: nextId++, page, x: clamp(x, 0.7), y: clamp(y, 0.95), width: 0.3 }
    setSpots((list) => [...list, spot])
    setSelected(spot.id)
  }
  const change = (id: number, next: Partial<Spot>) => setSpots((list) => list.map((s) => (s.id === id ? { ...s, ...next } : s)))

  const remove = (id: number) => setSpots((list) => list.filter((s) => s.id !== id))

  const share = (e: React.PointerEvent | React.MouseEvent) => {
    const box = pageRef.current!.getBoundingClientRect()
    return { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }
  }
  const startDrag = (e: React.PointerEvent, spot: Spot) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    ;(e.currentTarget as HTMLElement).focus()
    const at = share(e)
    grab.current = { x: at.x - spot.x, y: at.y - spot.y }
    setSelected(spot.id)
  }
  const drag = (e: React.PointerEvent, spot: Spot) => {
    if (!grab.current) return
    const at = share(e)
    change(spot.id, { x: clamp(at.x - grab.current.x, 1 - spot.width), y: clamp(at.y - grab.current.y, 0.98) })
  }

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    sizing.current = true
  }
  const resize = (e: React.PointerEvent, spot: Spot) => {
    if (sizing.current) change(spot.id, { width: Math.max(0.08, Math.min(share(e).x - spot.x, 1 - spot.x)) })
  }

  return (
    <ToolPage title="Sign PDF" subtitle="Draw, type or upload your signature and place it on the page">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      <ErrorText>{error}</ErrorText>
      <div className="grid flex-1 grid-cols-1 gap-4 md:min-h-0 lg:grid-cols-[24rem_1fr]">
        <div className="space-y-3 lg:min-h-0 lg:overflow-auto">
          <Segmented label="Signature type" value={mode} onChange={setMode} options={[{ value: 'draw', label: 'Draw' }, { value: 'type', label: 'Type' }, { value: 'upload', label: 'Upload' }]} />
          {mode !== 'upload' && <Segmented label="Ink colour" value={ink} onChange={setInk} options={INKS} />}
          {/* Kept mounted so a drawing survives a look at the other tabs. */}
          <div className={cn(mode !== 'draw' && 'hidden')}>
            <SignaturePad color={ink} onChange={setDrawn} />
          </div>
          {mode === 'type' && (
            <input aria-label="Your name" placeholder="Your name" className={`${fieldClass} w-full max-w-sm`} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          )}
          {mode === 'upload' && (
            <div className="space-y-2">
              <UploadButton accept="image/*" onFile={setPicture} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4" checked={removeWhite} onChange={(e) => setRemoveWhite(e.target.checked)} />
                Remove the white background
              </label>
            </div>
          )}
          {signatureUrl && mode !== 'draw' && (
            <div className="max-w-sm rounded-md border bg-white p-2">
              <img src={signatureUrl} alt="Your signature" className="mx-auto max-h-20" />
            </div>
          )}
          {/* Each new one sits above the last, so none hides another. */}
          <Button variant="outline" size="sm" disabled={!pdf || !signature} onClick={() => add(0.55, 0.8 - (onPage.length % 8) * 0.09)}>
            <Plus className="h-4 w-4" />
            {onPage.length ? 'Add another' : 'Add to this page'}
          </Button>
          <p className="text-sm text-muted-foreground">
            {spots.length ? `${spots.length} placed. Drag to move, pull the corner to resize, ✕ to remove.` : 'Click the page where you want to sign.'}
          </p>
          <Button
            disabled={busy || !file || !signature || !spots.length}
            onClick={() => run(async () => downloadBytes(await placeImage(file!, await canvasBytes(signature!, 'image/png'), spots), `${baseName(file!.name)}-signed.pdf`, 'application/pdf'))}
          >
            <Download className="h-4 w-4" />
            {busy ? 'Working…' : 'Download signed PDF'}
          </Button>
        </div>
        <PagePreview
          className="min-h-96"
          url={pageUrl}
          page={page}
          pageCount={pdf?.pageCount ?? 0}
          onPage={setPage}
          pageRef={pageRef}
          onPageClick={(e) => {
            if ((e.target as HTMLElement).closest('[data-spot]')) return
            // A click places the first signature only. After that it just deselects.
            if (spots.length || !signature) return setSelected(null)
            const at = share(e)
            add(at.x - 0.15, at.y - 0.03)
          }}
        >
          {signatureUrl && onPage.map((spot) => (
            <div
              key={spot.id}
              data-spot
              tabIndex={0}
              className={cn('absolute cursor-move touch-none outline-dashed outline-1 outline-transparent hover:outline-blue-500', spot.id === selected && 'outline-blue-500')}
              style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, width: `${spot.width * 100}%` }}
              onFocus={() => setSelected(spot.id)}
              onPointerDown={(e) => startDrag(e, spot)}
              onPointerMove={(e) => drag(e, spot)}
              onPointerUp={() => { grab.current = null }}
              onKeyDown={(e) => {
                if (e.key !== 'Delete' && e.key !== 'Backspace') return
                e.preventDefault()
                remove(spot.id)
              }}
            >
              <img src={signatureUrl} alt="Placed signature" draggable={false} className="block w-full" />
              {spot.id === selected && (
                <>
                  <button
                    type="button"
                    aria-label="Remove signature"
                    className="absolute -right-3 -top-3 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white shadow"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => remove(spot.id)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span
                    aria-label="Resize signature"
                    className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize touch-none rounded-sm border-2 border-blue-600 bg-white"
                    onPointerDown={startResize}
                    onPointerMove={(e) => resize(e, spot)}
                    onPointerUp={() => { sizing.current = false }}
                  />
                </>
              )}
            </div>
          ))}
        </PagePreview>
      </div>
    </ToolPage>
  )
}
