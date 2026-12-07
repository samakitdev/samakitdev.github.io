import { useState } from 'react'
import { encodeCanvas, newCanvas, thumbnail } from '@/lib/imageCanvas'
import { formatBytes } from '@/utils/formatBytes'
import { IMAGE_TYPES, MAX_PIXELS, outputName, outputType, sizeChange, targetSize, type ImageType, type Resize } from '@/utils/image'
import { DownloadAll, ResultGrid, type ImageResult } from './imageShared'
import { Button } from './ui/button'
import { FileDrop, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage } from './shared'

async function processImage(file: File, resize: Resize, format: ImageType | 'same', quality: number, taken: string[]): Promise<ImageResult> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (e) {
    throw new Error(`${file.name} is not an image this browser can read.`, { cause: e })
  }
  try {
    const { width, height } = targetSize(bitmap.width, bitmap.height, resize)
    if (width * height > MAX_PIXELS) throw new Error(`${file.name}: ${width} × ${height} is too large to create in a browser.`)
    const type = outputType(file.type, format)
    const canvas = newCanvas(width, height)
    const context = canvas.getContext('2d')!
    // JPG has no transparency; without this, clear areas turn black.
    if (type === 'image/jpeg') {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, width, height)
    }
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, width, height)

    let blob = await encodeCanvas(canvas, type, quality / 100)
    // Saving again can make a well-compressed file bigger. Then the original is the better result.
    const keep = width === bitmap.width && height === bitmap.height && type === file.type && blob.size >= file.size
    if (keep) blob = file
    const change = keep ? 'original kept' : sizeChange(file.size, blob.size)
    return {
      name: outputName(file.name, type, taken),
      blob,
      thumb: thumbnail(canvas),
      detail: `${width} × ${height} · ${formatBytes(file.size)} → ${formatBytes(blob.size)} (${change})`,
    }
  } finally {
    bitmap.close()
  }
}

export default function ImageResizer() {
  const [files, setFiles] = useState<File[]>([])
  const [resize, setResize] = useState<Resize>({ mode: 'none', percent: 50, width: null, height: null, keepRatio: true })
  const [format, setFormat] = useState<ImageType | 'same'>('same')
  const [quality, setQuality] = useState(80)
  const [results, setResults] = useState<ImageResult[]>([])
  const [progress, setProgress] = useState('')
  const { busy, error, run } = useJob()

  // Old results no longer match once a setting or the files change.
  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setResults([])
  }
  const changeResize = (patch: Partial<Resize>) => change(setResize)({ ...resize, ...patch })
  const side = (value: string) => (value ? Number(value) : null)

  const start = () => run(async () => {
    setResults([])
    const done: ImageResult[] = []
    const failures: string[] = []
    for (const [i, file] of files.entries()) {
      setProgress(`Image ${i + 1} of ${files.length}…`)
      try {
        done.push(await processImage(file, resize, format, quality, done.map((r) => r.name)))
        setResults([...done])
      } catch (e) {
        failures.push((e as Error).message)
      }
    }
    setProgress('')
    if (failures.length) throw new Error(failures.join(' '))
  })

  return (
    <ToolPage title="Image Resizer & Compressor" subtitle="Make images smaller in pixels, in file size or both">
      <FileDrop accept="image/*" multiple label="Choose images" onFiles={change(setFiles)}>
        {files.length === 0 ? 'or drop here' : files.length === 1 ? `${files[0].name} (${formatBytes(files[0].size)})` : `${files.length} images`}
      </FileDrop>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Segmented
          label="Resize"
          value={resize.mode}
          onChange={(mode) => changeResize({ mode })}
          options={[{ value: 'none', label: 'Keep size' }, { value: 'pixels', label: 'Pixels' }, { value: 'percent', label: 'Percent' }]}
        />
        {resize.mode === 'percent' && (
          <label className="flex items-center gap-2 text-sm">
            <input aria-label="Percentage" type="number" min={1} className={`${fieldClass} w-24`} value={resize.percent || ''} onChange={(e) => changeResize({ percent: Number(e.target.value) })} />
            %
          </label>
        )}
        {resize.mode === 'pixels' && (
          <>
            <input aria-label="Width in pixels" type="number" min={1} placeholder="Width" className={`${fieldClass} w-24`} value={resize.width ?? ''} onChange={(e) => changeResize({ width: side(e.target.value) })} />
            <span aria-hidden>×</span>
            <input aria-label="Height in pixels" type="number" min={1} placeholder="Height" className={`${fieldClass} w-24`} value={resize.height ?? ''} onChange={(e) => changeResize({ height: side(e.target.value) })} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={resize.keepRatio} onChange={(e) => changeResize({ keepRatio: e.target.checked })} />
              Keep proportions
            </label>
          </>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <select aria-label="Save as" className={fieldClass} value={format} onChange={(e) => change(setFormat)(e.target.value as ImageType | 'same')}>
          <option value="same">Same format</option>
          {Object.entries(IMAGE_TYPES).map(([value, { label }]) => <option key={value} value={value}>Save as {label}</option>)}
        </select>
        {format !== 'image/png' && (
          <label className="flex items-center gap-2 text-sm">
            Quality
            <input type="range" min={10} max={100} step={5} value={quality} onChange={(e) => change(setQuality)(Number(e.target.value))} />
            <span className="w-10 tabular-nums">{quality}%</span>
          </label>
        )}
        <Button disabled={busy || !files.length} onClick={start}>{busy ? progress || 'Working…' : 'Process'}</Button>
        {!busy && <DownloadAll results={results} name="images.zip" />}
      </div>
      <ErrorText>{error}</ErrorText>
      <ResultGrid results={results} />
    </ToolPage>
  )
}
