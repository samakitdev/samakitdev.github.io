/** Pieces shared by the image tools. */
import { Download } from 'lucide-react'
import { downloadBlob } from '@/lib/files'
import { zipFiles } from '@/utils/zip'
import { Button } from './ui/button'
import { downloadBytes } from './pdfShared'

export interface ImageResult {
  name: string
  blob: Blob
  thumb: string
  detail: string
}

export function DownloadAll({ results, name }: { results: ImageResult[]; name: string }) {
  if (results.length < 2) return null
  const download = async () => {
    const files = await Promise.all(results.map(async (r) => ({ name: r.name, bytes: new Uint8Array(await r.blob.arrayBuffer()) })))
    downloadBytes(zipFiles(files), name, 'application/zip')
  }
  return (
    <Button variant="outline" onClick={download}>
      <Download className="h-4 w-4" />
      Download all (ZIP)
    </Button>
  )
}

export function ResultGrid({ results }: { results: ImageResult[] }) {
  return (
    <ol className="grid flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3 md:min-h-0 md:overflow-auto">
      {results.map((result) => (
        <li key={result.name} className="rounded-md border p-2">
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded bg-muted/40">
            <img src={result.thumb} alt={result.name} className="max-h-full max-w-full" />
          </div>
          <p className="pt-1 text-center text-xs text-muted-foreground">{result.detail}</p>
          <Button variant="ghost" size="sm" className="mt-1 w-full" title={result.name} onClick={() => downloadBlob(result.blob, result.name)}>
            <Download className="h-4 w-4 shrink-0" />
            <span className="truncate">{result.name}</span>
          </Button>
        </li>
      ))}
    </ol>
  )
}
