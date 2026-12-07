import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Download } from 'lucide-react'
import { downloadBlob } from '@/lib/files'
import { encodeCanvas, newCanvas } from '@/lib/imageCanvas'
import { dragCrop, startCrop, type Handle, type Rect } from '@/utils/crop'
import { IMAGE_TYPES, MAX_PIXELS, outputName, outputType, type ImageType } from '@/utils/image'
import { baseName } from '@/utils/zip'
import { Button } from './ui/button'
import { FileDrop, useJob } from './pdfShared'
import { ErrorText, fieldClass, ToolPage } from './shared'

const RATIOS = [
  { label: 'Free shape', value: null },
  { label: '1:1 square', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:4', value: 3 / 4 },
  { label: '3:2', value: 3 / 2 },
  { label: '2:3', value: 2 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
]

const HANDLES: { handle: Handle; className: string }[] = [
  { handle: 'nw', className: 'left-0 top-0 cursor-nwse-resize' },
  { handle: 'n', className: 'left-1/2 top-0 cursor-ns-resize' },
  { handle: 'ne', className: 'left-full top-0 cursor-nesw-resize' },
  { handle: 'e', className: 'left-full top-1/2 cursor-ew-resize' },
  { handle: 'se', className: 'left-full top-full cursor-nwse-resize' },
  { handle: 's', className: 'left-1/2 top-full cursor-ns-resize' },
  { handle: 'sw', className: 'left-0 top-full cursor-nesw-resize' },
  { handle: 'w', className: 'left-0 top-1/2 cursor-ew-resize' },
]

const PREVIEW_SIDE = 1600

export default function ImageCropper() {
  const [file, setFile] = useState<File | null>(null)
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null)
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, width: 1, height: 1 })
  const [ratio, setRatio] = useState<number | null>(null)
  const [format, setFormat] = useState<ImageType | 'same'>('same')
  const [quality, setQuality] = useState(90)
  const preview = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ handle: Handle; x: number; y: number; rect: Rect } | null>(null)
  const { busy, error, run } = useJob()

  // A drawn canvas rather than an <img>: the Docker build's policy does not allow blob: images.
  useEffect(() => {
    const canvas = preview.current
    if (!canvas || !bitmap) return
    const scale = Math.min(1, PREVIEW_SIDE / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return () => bitmap.close()
  }, [bitmap])

  const open = ([chosen]: File[]) => run(async () => {
    if (!chosen) return
    let next: ImageBitmap
    try {
      next = await createImageBitmap(chosen, { imageOrientation: 'from-image' })
    } catch (e) {
      throw new Error(`${chosen.name} is not an image this browser can read.`, { cause: e })
    }
    setFile(chosen)
    setBitmap(next)
    setRect(startCrop(next, ratio))
  })

  const change = (handle: Handle, dx: number, dy: number, from = rect) => {
    if (bitmap) setRect(dragCrop(from, handle, dx, dy, bitmap, ratio))
  }

  const grab = (handle: Handle) => (e: PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { handle, x: e.clientX, y: e.clientY, rect }
  }
  const move = (e: PointerEvent) => {
    const start = drag.current
    if (!start || !bitmap || !preview.current) return
    const scale = bitmap.width / preview.current.clientWidth
    change(start.handle, (e.clientX - start.x) * scale, (e.clientY - start.y) * scale, start.rect)
  }
  const release = () => {
    drag.current = null
  }

  const nudge = (e: KeyboardEvent) => {
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const arrow = arrows[e.key]
    if (!arrow) return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    change('move', arrow[0] * step, arrow[1] * step)
  }

  const save = () => run(async () => {
    if (!file || !bitmap) return
    const { x, y, width, height } = rect
    if (width * height > MAX_PIXELS) throw new Error(`${width} × ${height} is too large to create in a browser.`)
    const type = outputType(file.type, format)
    const canvas = newCanvas(width, height)
    const context = canvas.getContext('2d')!
    // JPG has no transparency; without this, clear areas turn black.
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, width, height)
    }
    context.drawImage(bitmap, x, y, width, height, 0, 0, width, height)
    downloadBlob(await encodeCanvas(canvas, type, quality / 100), outputName(`${baseName(file.name)}-cropped.image`, type))
  })

  const numberField = (label: string, value: number, apply: (next: number) => void) => (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <input type="number" min={0} className={`${fieldClass} w-24`} value={value} onChange={(e) => apply(Number(e.target.value))} />
    </label>
  )

  const type = file ? outputType(file.type, format) : null

  return (
    <ToolPage title="Image Cropper" subtitle="Cut a picture down to the part you want">
      <FileDrop accept="image/*" label="Choose an image" onFiles={open}>
        {file && bitmap ? `${file.name} (${bitmap.width} × ${bitmap.height})` : 'or drop here'}
      </FileDrop>
      <ErrorText>{error}</ErrorText>
      {bitmap && (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <select
              aria-label="Shape"
              className={fieldClass}
              value={RATIOS.findIndex((r) => r.value === ratio)}
              onChange={(e) => {
                const next = RATIOS[Number(e.target.value)].value
                setRatio(next)
                setRect(startCrop(bitmap, next))
              }}
            >
              {RATIOS.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
            </select>
            {numberField('Left', rect.x, (n) => change('move', n - rect.x, 0))}
            {numberField('Top', rect.y, (n) => change('move', 0, n - rect.y))}
            {numberField('Width', rect.width, (n) => change('e', n - rect.width, 0))}
            {numberField('Height', rect.height, (n) => change('s', 0, n - rect.height))}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <select aria-label="Save as" className={fieldClass} value={format} onChange={(e) => setFormat(e.target.value as ImageType | 'same')}>
              <option value="same">Same format</option>
              {Object.entries(IMAGE_TYPES).map(([value, { label }]) => <option key={value} value={value}>Save as {label}</option>)}
            </select>
            {type !== 'image/png' && (
              <label className="flex items-center gap-2 text-sm">
                Quality
                <input type="range" min={10} max={100} step={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
                <span className="w-10 tabular-nums">{quality}%</span>
              </label>
            )}
            <Button disabled={busy} onClick={save}>
              <Download className="h-4 w-4" />
              Download crop
            </Button>
          </div>
        </>
      )}
      {/* Padding leaves room for the handles on the image's edges. */}
      <div className={bitmap ? 'flex justify-center p-2' : 'hidden'}>
        <div className="relative max-w-full">
          <canvas ref={preview} className="block max-h-[60vh] max-w-full" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {bitmap && <div className="absolute shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]" style={boxStyle(rect, bitmap)} />}
          </div>
          {bitmap && (
            <div
              role="group"
              tabIndex={0}
              aria-label="Crop box. Arrow keys move it."
              className="absolute cursor-move touch-none border border-white outline outline-1 outline-black/60 focus-visible:outline-2 focus-visible:outline-ring"
              style={boxStyle(rect, bitmap)}
              onPointerDown={grab('move')}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={release}
              onKeyDown={nudge}
            >
              {/* Rule-of-thirds lines. White with a dark edge, to show on light and dark pictures. */}
              {['33.333%', '66.667%'].map((at) => (
                <span key={at} aria-hidden className="pointer-events-none">
                  <span className="absolute inset-y-0 w-px bg-white/70 shadow-[0_0_1px_rgba(0,0,0,0.8)]" style={{ left: at }} />
                  <span className="absolute inset-x-0 h-px bg-white/70 shadow-[0_0_1px_rgba(0,0,0,0.8)]" style={{ top: at }} />
                </span>
              ))}
              {HANDLES.map(({ handle, className }) => (
                <span
                  key={handle}
                  aria-hidden
                  onPointerDown={grab(handle)}
                  className={`absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-black/60 bg-white ${className}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolPage>
  )
}

function boxStyle(rect: Rect, image: { width: number; height: number }) {
  return {
    left: `${(rect.x / image.width) * 100}%`,
    top: `${(rect.y / image.height) * 100}%`,
    width: `${(rect.width / image.width) * 100}%`,
    height: `${(rect.height / image.height) * 100}%`,
  }
}
