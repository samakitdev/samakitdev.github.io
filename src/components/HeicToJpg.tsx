import { useState } from 'react'
import { encodeCanvas, newCanvas, thumbnail } from '@/lib/imageCanvas'
import { formatBytes } from '@/utils/formatBytes'
import type { Pixels } from '@/utils/heic'
import type { HeicResponse } from '@/utils/heic.worker'
import { outputName, type ImageType } from '@/utils/image'
import { DownloadAll, ResultGrid, type ImageResult } from './imageShared'
import { Button } from './ui/button'
import { FileDrop, useJob } from './pdfShared'
import { ErrorText, Segmented, ToolPage } from './shared'

/** A worker for each photo: one that has failed never answers again, and its memory is freed. */
async function decode(file: File): Promise<Pixels> {
  const bytes = await file.arrayBuffer()
  const worker = new Worker(new URL('../utils/heic.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<HeicResponse>) =>
        'error' in e.data ? reject(new Error(e.data.error)) : resolve(e.data.pixels)
      worker.onerror = () => reject(new Error('The HEIC decoder could not run in this browser.'))
      worker.postMessage(bytes, [bytes])
    })
  } finally {
    worker.terminate()
  }
}

export default function HeicToJpg() {
  const [files, setFiles] = useState<File[]>([])
  const [type, setType] = useState<ImageType>('image/jpeg')
  const [quality, setQuality] = useState(90)
  const [results, setResults] = useState<ImageResult[]>([])
  const [progress, setProgress] = useState('')
  const { busy, error, run } = useJob()

  // Old results no longer match once a setting or the files change.
  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setResults([])
  }

  const convert = () => run(async () => {
    setResults([])
    const done: ImageResult[] = []
    const failures: string[] = []
    for (const [i, file] of files.entries()) {
      setProgress(`Photo ${i + 1} of ${files.length}…`)
      try {
        const { data, width, height } = await decode(file)
        const canvas = newCanvas(width, height)
        canvas.getContext('2d')!.putImageData(new ImageData(data, width, height), 0, 0)
        const blob = await encodeCanvas(canvas, type, quality / 100)
        done.push({
          name: outputName(file.name, type, done.map((r) => r.name)),
          blob,
          thumb: thumbnail(canvas),
          detail: `${width} × ${height} · ${formatBytes(blob.size)}`,
        })
        setResults([...done])
      } catch (e) {
        failures.push(`${file.name}: ${(e as Error).message}`)
      }
    }
    setProgress('')
    if (failures.length) throw new Error(failures.join(' '))
  })

  return (
    <ToolPage title="HEIC to JPG" subtitle="Convert iPhone HEIC photos to JPG or PNG">
      <FileDrop accept=".heic,.heif,image/heic,image/heif" multiple label="Choose HEIC photos" onFiles={change(setFiles)}>
        {files.length === 0 ? 'or drop here' : files.length === 1 ? `${files[0].name} (${formatBytes(files[0].size)})` : `${files.length} photos`}
      </FileDrop>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Segmented label="Image format" value={type} onChange={change(setType)} options={[{ value: 'image/jpeg', label: 'JPG' }, { value: 'image/png', label: 'PNG' }]} />
        {type === 'image/jpeg' && (
          <label className="flex items-center gap-2 text-sm">
            Quality
            <input type="range" min={50} max={100} step={5} value={quality} onChange={(e) => change(setQuality)(Number(e.target.value))} />
            <span className="w-10 tabular-nums">{quality}%</span>
          </label>
        )}
        <Button disabled={busy || !files.length} onClick={convert}>{busy ? progress || 'Working…' : 'Convert'}</Button>
        {!busy && <DownloadAll results={results} name="photos.zip" />}
      </div>
      <ErrorText>{error}</ErrorText>
      <ResultGrid results={results} />
    </ToolPage>
  )
}
