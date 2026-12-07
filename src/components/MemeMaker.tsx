import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Download, MoveDiagonal2, Plus, RotateCw, X } from 'lucide-react'
import '@fontsource/anton/400.css'
import '@fontsource/dancing-script/600.css'
import { downloadBlob } from '@/lib/files'
import { encodeCanvas, newCanvas } from '@/lib/imageCanvas'
import { cn } from '@/lib/utils'
import { IMAGE_TYPES, outputName, outputType, type ImageType } from '@/utils/image'
import { clampPlace, dragSize, handleAngle, LINE_HEIGHT, MAX_SIZE, MIN_SIZE, newText, normalizeAngle, wrapText, type MemeText } from '@/utils/meme'
import { baseName } from '@/utils/zip'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { FileDrop, useJob } from './pdfShared'
import { ErrorText, fieldClass, ToolPage } from './shared'

// Anton and Dancing Script come with the app; the rest are whatever the device has under that name.
const FONTS: Record<string, { label: string; family: string; weight: number }> = {
  anton: { label: 'Anton (classic meme)', family: 'Anton, Impact, sans-serif', weight: 400 },
  arial: { label: 'Arial', family: 'Arial, Helvetica, sans-serif', weight: 700 },
  comic: { label: 'Comic Sans', family: '"Comic Sans MS", "Comic Neue", cursive', weight: 700 },
  georgia: { label: 'Georgia', family: 'Georgia, serif', weight: 700 },
  courier: { label: 'Courier', family: '"Courier New", Courier, monospace', weight: 700 },
  script: { label: 'Dancing Script', family: '"Dancing Script", cursive', weight: 600 },
}

const MAX_SIDE = 4096

const cssFont = ({ font }: MemeText, pixels: number) => `${FONTS[font].weight} ${pixels}px ${FONTS[font].family}`

/** A text broken into lines, with the box around it, in pixels of the picture. */
function layOut(context: CanvasRenderingContext2D, item: MemeText, width: number) {
  const pixels = item.size * width
  context.font = cssFont(item, pixels)
  const measure = (line: string) => context.measureText(line).width
  const lines = wrapText(item.text, width * 0.96, measure)
  return {
    item,
    pixels,
    lines,
    // The extra room covers the outline and slanted letters.
    width: Math.max(pixels, ...lines.map(measure)) + pixels * 0.3,
    height: lines.length * pixels * LINE_HEIGHT,
  }
}

type Grip = 'move' | 'turn' | 'size'

export default function MemeMaker() {
  const [file, setFile] = useState<File | null>(null)
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null)
  const [texts, setTexts] = useState<MemeText[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [format, setFormat] = useState<ImageType | 'same'>('same')
  const [fontsLoaded, setFontsLoaded] = useState(0)
  const preview = useRef<HTMLCanvasElement>(null)
  const textBox = useRef<HTMLTextAreaElement>(null)
  const focusText = useRef(false)
  const drag = useRef<{ grip: Grip; id: number; x: number; y: number; from: MemeText } | null>(null)
  const { busy, error, run } = useJob()

  // A canvas draws with a stand-in until a font has loaded, so load each one in use and draw again.
  const used = texts.map((t) => `${t.font}:${t.text}`).join('\n')
  useEffect(() => {
    let current = true
    const loading = texts.map((t) => document.fonts.load(cssFont(t, 40), t.text))
    Promise.all(loading).then((faces) => {
      if (current && faces.some((f) => f.length)) setFontsLoaded((n) => n + 1)
    }, () => {})
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new font or new letters need loading
  }, [used])

  const boxes = useMemo(() => {
    if (!bitmap) return []
    const context = newCanvas(1, 1).getContext('2d')!
    return texts.map((item) => layOut(context, item, bitmap.width))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a loaded font changes the measurements
  }, [texts, bitmap, fontsLoaded])

  // The preview is the finished picture at full size, shrunk by CSS.
  useEffect(() => {
    const canvas = preview.current
    if (!canvas || !bitmap) return
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')!
    context.drawImage(bitmap, 0, 0)
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineJoin = 'round'
    for (const { item, pixels, lines } of boxes) {
      context.save()
      context.translate(item.x * bitmap.width, item.y * bitmap.height)
      context.rotate((item.angle * Math.PI) / 180)
      context.font = cssFont(item, pixels)
      context.fillStyle = item.color
      context.strokeStyle = item.outlineColor
      context.lineWidth = pixels * 0.14
      lines.forEach((line, i) => {
        const y = (i - (lines.length - 1) / 2) * pixels * LINE_HEIGHT
        // The outline goes first, so the letters cover its inner half.
        if (item.outline) context.strokeText(line, 0, y)
        context.fillText(line, 0, y)
      })
      context.restore()
    }
  }, [boxes, bitmap])

  useEffect(() => () => bitmap?.close(), [bitmap])

  useEffect(() => {
    if (!focusText.current) return
    focusText.current = false
    textBox.current?.select()
  }, [selected])

  const open = ([chosen]: File[]) => run(async () => {
    if (!chosen) return
    let next: ImageBitmap
    try {
      next = await createImageBitmap(chosen, { imageOrientation: 'from-image' })
    } catch (e) {
      throw new Error(`${chosen.name} is not an image this browser can read.`, { cause: e })
    }
    const scale = MAX_SIDE / Math.max(next.width, next.height)
    if (scale < 1) {
      const full = next
      next = await createImageBitmap(full, {
        resizeWidth: Math.max(1, Math.round(full.width * scale)),
        resizeHeight: Math.max(1, Math.round(full.height * scale)),
        resizeQuality: 'high',
      })
      full.close()
    }
    setFile(chosen)
    setBitmap(next)
  })

  const change = (id: number, patch: Partial<MemeText>) => setTexts((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const add = () => {
    // Taken from the list, not a counter: a counter restarts on hot reload while the texts stay.
    const item = newText(Math.max(0, ...texts.map((t) => t.id)) + 1, texts)
    focusText.current = true
    setTexts([...texts, item])
    setSelected(item.id)
  }

  const remove = (id: number) => {
    setTexts((list) => list.filter((t) => t.id !== id))
    setSelected(null)
  }

  const grab = (item: MemeText, grip: Grip) => (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    // preventDefault stops the browser focusing the text, which the arrow and Delete keys need.
    e.currentTarget.closest<HTMLElement>('[data-text]')?.focus()
    drag.current = { grip, id: item.id, x: e.clientX, y: e.clientY, from: item }
    setSelected(item.id)
  }
  const move = (e: PointerEvent) => {
    const start = drag.current
    if (!start || !preview.current) return
    const picture = preview.current.getBoundingClientRect()
    const { from } = start
    const centre = { x: picture.left + from.x * picture.width, y: picture.top + from.y * picture.height }
    const dx = e.clientX - centre.x
    const dy = e.clientY - centre.y
    if (start.grip === 'turn') {
      change(start.id, { angle: handleAngle(dx, dy, e.shiftKey ? 15 : 1) })
    } else if (start.grip === 'size') {
      change(start.id, { size: dragSize(from.size, Math.hypot(start.x - centre.x, start.y - centre.y), Math.hypot(dx, dy)) })
    } else {
      change(start.id, {
        x: clampPlace(from.x + (e.clientX - start.x) / picture.width),
        y: clampPlace(from.y + (e.clientY - start.y) / picture.height),
      })
    }
  }
  const release = () => {
    drag.current = null
  }

  const keys = (item: MemeText) => (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      remove(item.id)
      return
    }
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const arrow = arrows[e.key]
    if (!arrow) return
    e.preventDefault()
    const step = e.shiftKey ? 0.05 : 0.005
    change(item.id, { x: clampPlace(item.x + arrow[0] * step), y: clampPlace(item.y + arrow[1] * step) })
  }

  const save = () => run(async () => {
    if (!file || !preview.current) return
    const type = outputType(file.type, format)
    let canvas = preview.current
    // JPG has no transparency; without this, clear areas turn black.
    if (type === 'image/jpeg') {
      canvas = newCanvas(canvas.width, canvas.height)
      const context = canvas.getContext('2d')!
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(preview.current, 0, 0)
    }
    downloadBlob(await encodeCanvas(canvas, type, 0.92), outputName(`${baseName(file.name)}-meme.image`, type))
  })

  const current = texts.find((t) => t.id === selected)

  const colorField = (label: string, value: string, apply: (next: string) => void, disabled = false) => (
    <input
      type="color"
      aria-label={label}
      disabled={disabled}
      className="h-9 w-12 cursor-pointer rounded-md border bg-transparent disabled:cursor-default disabled:opacity-40"
      value={value}
      onChange={(e) => apply(e.target.value)}
    />
  )

  return (
    <ToolPage title="Meme Maker" subtitle="Put your own captions on a photo">
      <FileDrop accept="image/*" label={bitmap ? 'Change photo' : 'Add photo'} onFiles={open}>
        {file && bitmap ? `${file.name} (${bitmap.width} × ${bitmap.height})` : 'or drop here'}
      </FileDrop>
      <ErrorText>{error}</ErrorText>
      {bitmap && (
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Button variant="outline" onClick={add}>
            <Plus className="h-4 w-4" />
            Add text
          </Button>
          <select aria-label="Save as" className={fieldClass} value={format} onChange={(e) => setFormat(e.target.value as ImageType | 'same')}>
            <option value="same">Same format</option>
            {Object.entries(IMAGE_TYPES).map(([value, { label }]) => <option key={value} value={value}>Save as {label}</option>)}
          </select>
          <Button disabled={busy} onClick={save}>
            <Download className="h-4 w-4" />
            Download meme
          </Button>
        </div>
      )}
      <div className={bitmap ? 'flex shrink-0 flex-col items-start gap-4 lg:flex-row' : 'hidden'}>
        {/* Padding leaves room for the handles of a text at the picture's edge. */}
        <div className="flex w-full min-w-0 flex-1 justify-center py-10 lg:px-4">
          <div className="relative max-w-full self-start">
            <canvas ref={preview} aria-label="Meme preview" className="block max-h-[65vh] max-w-full" onPointerDown={() => setSelected(null)} />
            {bitmap && boxes.map(({ item, width, height }) => {
              const active = item.id === selected
              return (
                <div
                  key={item.id}
                  data-text
                  role="group"
                  tabIndex={0}
                  aria-label={`Text: ${item.text}. Arrow keys move it, Delete removes it.`}
                  className={cn(
                    'absolute cursor-move touch-none outline-none',
                    active ? 'border border-white ring-1 ring-blue-500' : 'hover:border hover:border-dashed hover:border-white focus-visible:ring-2 focus-visible:ring-ring',
                  )}
                  style={{
                    left: `${item.x * 100}%`,
                    top: `${item.y * 100}%`,
                    width: `${(width / bitmap.width) * 100}%`,
                    height: `${(height / bitmap.height) * 100}%`,
                    // Not Tailwind's translate classes: they use `transform`, which would be turned by `rotate`.
                    translate: '-50% -50%',
                    rotate: `${item.angle}deg`,
                  }}
                  onFocus={() => setSelected(item.id)}
                  onPointerDown={grab(item, 'move')}
                  onPointerMove={move}
                  onPointerUp={release}
                  onPointerCancel={release}
                  onKeyDown={keys(item)}
                >
                  {active && (
                    <>
                      <button
                        aria-label="Remove text"
                        title="Remove text"
                        className="absolute right-0 top-0 flex h-6 w-6 -translate-y-1/2 translate-x-1/2 cursor-pointer items-center justify-center rounded-full border border-black/60 bg-white text-black"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => remove(item.id)}
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <span aria-hidden className="absolute bottom-full left-1/2 h-3 w-px bg-white shadow-[0_0_1px_rgba(0,0,0,0.8)]" />
                      <span
                        aria-hidden
                        title="Drag to rotate"
                        className="absolute bottom-[calc(100%+0.75rem)] left-1/2 flex h-6 w-6 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-black/60 bg-white text-black active:cursor-grabbing"
                        onPointerDown={grab(item, 'turn')}
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </span>
                      <span
                        aria-hidden
                        title="Drag to resize"
                        className="absolute bottom-0 right-0 flex h-6 w-6 translate-x-1/2 translate-y-1/2 cursor-nwse-resize items-center justify-center rounded-full border border-black/60 bg-white text-black"
                        onPointerDown={grab(item, 'size')}
                      >
                        <MoveDiagonal2 className="h-3.5 w-3.5" />
                      </span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 rounded-lg border p-4 text-sm lg:w-72">
          {current ? (
            <>
              <Textarea
                ref={textBox}
                aria-label="Text"
                rows={3}
                value={current.text}
                onChange={(e) => change(current.id, { text: e.target.value })}
              />
              <label className="flex flex-col gap-1">
                Font
                <select className={fieldClass} value={current.font} onChange={(e) => change(current.id, { font: e.target.value })}>
                  {Object.entries(FONTS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="flex justify-between">
                  Size <span className="tabular-nums text-muted-foreground">{Math.round(current.size * (bitmap?.width ?? 0))} px</span>
                </span>
                <input type="range" min={MIN_SIZE} max={MAX_SIZE} step={0.005} value={current.size} onChange={(e) => change(current.id, { size: Number(e.target.value) })} />
              </label>
              <label className="flex flex-col gap-1">
                <span className="flex justify-between">
                  Rotation <span className="tabular-nums text-muted-foreground">{current.angle}°</span>
                </span>
                <input type="range" min={-180} max={180} step={1} value={current.angle} onChange={(e) => change(current.id, { angle: normalizeAngle(Number(e.target.value)) })} />
              </label>
              <div className="flex items-center justify-between">
                Text colour
                {colorField('Text colour', current.color, (color) => change(current.id, { color }))}
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={current.outline} onChange={(e) => change(current.id, { outline: e.target.checked })} />
                  Outline
                </label>
                {colorField('Outline colour', current.outlineColor, (outlineColor) => change(current.id, { outlineColor }), !current.outline)}
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              {texts.length ? 'Click a text on the photo to change it.' : 'Press Add text to write your first caption.'}
            </p>
          )}
        </div>
      </div>
    </ToolPage>
  )
}
