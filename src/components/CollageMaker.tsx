import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'
import { downloadBlob } from '@/lib/files'
import { encodeCanvas, newCanvas, thumbnail } from '@/lib/imageCanvas'
import { cn } from '@/lib/utils'
import { CENTRE, collageCells, coverSource, dragFocus, FIXED_PLACES, MAX_ZOOM, moveItem, type Focus, type Layout } from '@/utils/collage'
import { IMAGE_TYPES, type ImageType } from '@/utils/image'
import { Button } from './ui/button'
import { FileDrop, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage } from './shared'

const MAX_PHOTOS = 16
// Photos are held no larger than this, so that sixteen phone pictures fit in memory.
const MAX_PHOTO_SIDE = 2560

const SHAPES = [
  { label: '1:1 square', ratio: 1 },
  { label: '4:5 portrait', ratio: 4 / 5 },
  { label: '9:16 story', ratio: 9 / 16 },
  { label: '3:2 landscape', ratio: 3 / 2 },
  { label: '16:9 wide', ratio: 16 / 9 },
]

const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'grid', label: 'Grid' },
  { value: '2x1', label: '2 × 1' },
  { value: '2x2', label: '2 × 2' },
  { value: 'big-left', label: 'Large left' },
  { value: 'big-top', label: 'Large top' },
  { value: 'row', label: 'One row' },
  { value: 'column', label: 'One column' },
]

const SIZES = [1080, 2048, 4096] // the longer side

/** A sample of a layout, made by the same code that places the photos. */
function LayoutSample({ layout, count, ratio, columns }: { layout: Layout; count: number; ratio: number; columns: number }) {
  const width = ratio >= 1 ? 60 : 60 * ratio
  const height = ratio >= 1 ? 60 / ratio : 60
  const cells = collageCells(count, layout, { width, height }, 2, columns)
  return (
    <span className="flex h-12 w-12 items-center justify-center">
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden className="h-full w-full fill-current">
        {cells.map((cell, i) => <rect key={i} {...cell} rx={1} />)}
      </svg>
    </span>
  )
}

interface Photo {
  id: number
  name: string
  bitmap: ImageBitmap
  thumb: string
  focus: Focus
  zoom: number
}

let nextId = 0

async function loadPhoto(file: File): Promise<Photo> {
  let bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height)
  if (scale < 1) {
    const full = bitmap
    bitmap = await createImageBitmap(full, {
      resizeWidth: Math.max(1, Math.round(full.width * scale)),
      resizeHeight: Math.max(1, Math.round(full.height * scale)),
      resizeQuality: 'high',
    })
    full.close()
  }
  const small = newCanvas(bitmap.width, bitmap.height)
  small.getContext('2d')!.drawImage(bitmap, 0, 0)
  return { id: nextId++, name: file.name, bitmap, thumb: thumbnail(small), focus: CENTRE, zoom: 1 }
}

export default function CollageMaker() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [layout, setLayout] = useState<Layout>('grid')
  const [columns, setColumns] = useState(0)
  const [shape, setShape] = useState(0)
  const [side, setSide] = useState(2048)
  const [gap, setGap] = useState(1) // percent of the longer side
  const [background, setBackground] = useState('#ffffff')
  const [format, setFormat] = useState<ImageType>('image/jpeg')
  const [selected, setSelected] = useState<number | null>(null) // the id of the photo the zoom applies to
  const [dragged, setDragged] = useState<number | null>(null) // the id of the thumbnail being moved
  const preview = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ index: number; x: number; y: number; focus: Focus } | null>(null)
  const { busy, error, run } = useJob()

  const { ratio } = SHAPES[shape]
  const width = Math.round(ratio >= 1 ? side : side * ratio)
  const height = Math.round(ratio >= 1 ? side / ratio : side)
  const cells = useMemo(
    () => collageCells(photos.length, layout, { width, height }, Math.round((side * gap) / 100), columns),
    [photos.length, layout, width, height, side, gap, columns],
  )

  // The preview is the finished picture at full size, shrunk by CSS.
  useEffect(() => {
    const canvas = preview.current
    if (!canvas) return
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')!
    context.fillStyle = background
    context.fillRect(0, 0, width, height)
    context.imageSmoothingQuality = 'high'
    cells.forEach((cell, i) => {
      const { bitmap, focus, zoom } = photos[i]
      const from = coverSource(bitmap, cell, focus, zoom)
      context.drawImage(bitmap, from.x, from.y, from.width, from.height, cell.x, cell.y, cell.width, cell.height)
    })
  }, [photos, cells, width, height, background])

  const held = useRef<Photo[]>([])
  useEffect(() => {
    held.current = photos
  }, [photos])
  useEffect(() => () => held.current.forEach((p) => p.bitmap.close()), [])

  const add = (files: File[]) => run(async () => {
    const room = MAX_PHOTOS - photos.length
    const problems: string[] = files.length > room ? [`A collage holds ${MAX_PHOTOS} photos; the rest were left out.`] : []
    for (const file of files.slice(0, room)) {
      try {
        const photo = await loadPhoto(file)
        setPhotos((list) => [...list, photo])
      } catch {
        problems.push(`${file.name} is not an image this browser can read.`)
      }
    }
    if (problems.length) throw new Error(problems.join(' '))
  })

  const remove = (photo: Photo) => {
    setPhotos((list) => list.filter((p) => p.id !== photo.id))
    photo.bitmap.close()
  }
  const reorder = (from: number, to: number) => setPhotos((list) => moveItem(list, from, to))

  // The list holds the pointer, not the thumbnail: reordering moves the thumbnail, which would drop it.
  const pickUp = (e: PointerEvent) => {
    const thumb = (e.target as HTMLElement).closest<HTMLElement>('[data-photo]')
    if (!thumb || e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragged(Number(thumb.dataset.photo))
    setSelected(Number(thumb.dataset.photo))
  }
  const carry = (e: PointerEvent) => {
    if (dragged === null) return
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('li[data-index]')
    const from = photos.findIndex((p) => p.id === dragged)
    if (over && from >= 0 && Number(over.dataset.index) !== from) reorder(from, Number(over.dataset.index))
  }
  const drop = () => setDragged(null)

  /** A pointer position in canvas pixels. */
  const point = (e: PointerEvent) => {
    const box = preview.current!.getBoundingClientRect()
    const scale = width / box.width
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale }
  }
  const grab = (e: PointerEvent) => {
    const at = point(e)
    const index = cells.findIndex((c) => at.x >= c.x && at.x < c.x + c.width && at.y >= c.y && at.y < c.y + c.height)
    if (index < 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { index, ...at, focus: photos[index].focus }
    setSelected(photos[index].id)
  }
  const move = (e: PointerEvent) => {
    const start = drag.current
    if (!start || !photos[start.index]) return
    const at = point(e)
    const { bitmap, zoom } = photos[start.index]
    const focus = dragFocus(start.focus, at.x - start.x, at.y - start.y, bitmap, cells[start.index], zoom)
    setPhotos((list) => list.map((p, i) => (i === start.index ? { ...p, focus } : p)))
  }
  const release = () => {
    drag.current = null
  }

  // The first photo is selected until another is picked.
  const current = Math.max(0, photos.findIndex((p) => p.id === selected))
  const setZoom = (zoom: number) => setPhotos((list) => list.map((p, i) => (i === current ? { ...p, zoom } : p)))

  const save = () => run(async () => {
    const blob = await encodeCanvas(preview.current!, format, 0.92)
    downloadBlob(blob, `collage.${IMAGE_TYPES[format].extension}`)
  })

  return (
    <ToolPage title="Collage Maker" subtitle="Put several photos together in one picture">
      <FileDrop accept="image/*" multiple label="Add photos" onFiles={add}>
        {photos.length ? `${photos.length} of ${MAX_PHOTOS} photos` : 'or drop here'}
      </FileDrop>
      <ErrorText>{error}</ErrorText>
      {photos.length > 0 && (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Segmented
              label="Layout"
              value={layout}
              onChange={setLayout}
              options={LAYOUTS.map(({ value, label }) => ({
                value,
                title: label,
                // One photo looks the same in every layout, so the samples show at least three.
                label: <LayoutSample layout={value} count={FIXED_PLACES[value] ?? Math.max(photos.length, 3)} ratio={ratio} columns={columns} />,
              }))}
            />
            {layout === 'grid' && (
              <select aria-label="Columns" className={fieldClass} value={columns} onChange={(e) => setColumns(Number(e.target.value))}>
                <option value={0}>Auto columns</option>
                {[2, 3, 4].map((n) => <option key={n} value={n}>{n} columns</option>)}
              </select>
            )}
            <select aria-label="Shape" className={fieldClass} value={shape} onChange={(e) => setShape(Number(e.target.value))}>
              {SHAPES.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm">
              Spacing
              <input type="range" min={0} max={5} step={0.5} value={gap} onChange={(e) => setGap(Number(e.target.value))} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              Background
              <input type="color" className="h-9 w-12 cursor-pointer rounded-md border bg-transparent" value={background} onChange={(e) => setBackground(e.target.value)} />
            </label>
          </div>
          {photos.length > (FIXED_PLACES[layout] ?? MAX_PHOTOS) && (
            <p className="shrink-0 text-sm text-muted-foreground">
              {layout === '2x1' ? '2 × 1 uses the first two photos' : '2 × 2 uses the first four photos'}. Drag thumbnails to choose which.
            </p>
          )}
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <select aria-label="Size" className={fieldClass} value={side} onChange={(e) => setSide(Number(e.target.value))}>
              {SIZES.map((s) => <option key={s} value={s}>{s} px</option>)}
            </select>
            <span className="text-sm tabular-nums text-muted-foreground">{width} × {height}</span>
            <select aria-label="Save as" className={fieldClass} value={format} onChange={(e) => setFormat(e.target.value as ImageType)}>
              {Object.entries(IMAGE_TYPES).map(([value, { label }]) => <option key={value} value={value}>Save as {label}</option>)}
            </select>
            <Button disabled={busy} onClick={save}>
              <Download className="h-4 w-4" />
              Download collage
            </Button>
          </div>
          <ol className="flex shrink-0 gap-2 overflow-x-auto pb-1" onPointerDown={pickUp} onPointerMove={carry} onPointerUp={drop} onPointerCancel={drop}>
            {photos.map((photo, i) => (
              <li key={photo.id} data-index={i} className={cn('w-24 shrink-0 rounded-md border p-1', i === current && 'border-foreground', dragged === photo.id && 'opacity-60')}>
                <img
                  src={photo.thumb}
                  alt={photo.name}
                  title={photo.name}
                  data-photo={photo.id}
                  draggable={false}
                  className="h-16 w-full cursor-grab touch-none select-none rounded object-cover active:cursor-grabbing"
                />
                <div className="flex justify-between pt-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Move ${photo.name} earlier`} disabled={i === 0} onClick={() => reorder(i, i - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Remove ${photo.name}`} onClick={() => remove(photo)}>
                    <X className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Move ${photo.name} later`} disabled={i === photos.length - 1} onClick={() => reorder(i, i + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          <label className="flex shrink-0 items-center justify-center gap-2 text-sm">
            Zoom photo {current + 1}
            <input type="range" min={1} max={MAX_ZOOM} step={0.05} value={photos[current].zoom} onChange={(e) => setZoom(Number(e.target.value))} />
            <span className="w-12 tabular-nums">{Math.round(photos[current].zoom * 100)}%</span>
          </label>
          <p className="shrink-0 text-center text-xs text-muted-foreground">Click a photo to zoom it, and drag it to choose which part shows. Drag a thumbnail to reorder.</p>
        </>
      )}
      <div className={photos.length ? 'flex justify-center' : 'hidden'}>
        <div className="relative max-w-full">
          <canvas
            ref={preview}
            aria-label="Collage preview"
            className="block max-h-[60vh] max-w-full cursor-move touch-none"
            onPointerDown={grab}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
          />
          {/* Marks the selected photo on screen only; it is not part of the download. */}
          {cells[current] && (
            <div
              aria-hidden
              className="pointer-events-none absolute border-2 border-blue-500"
              style={{
                left: `${(cells[current].x / width) * 100}%`,
                top: `${(cells[current].y / height) * 100}%`,
                width: `${(cells[current].width / width) * 100}%`,
                height: `${(cells[current].height / height) * 100}%`,
              }}
            />
          )}
        </div>
      </div>
    </ToolPage>
  )
}
