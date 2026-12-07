/** Pieces shared by the PDF tools. */
import { useRef, useState, type ReactNode } from 'react'
import { FileUp } from 'lucide-react'
import { downloadBlob } from '@/lib/files'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'

export const readFile = async (file: File) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) })

export function downloadBytes(bytes: Uint8Array, name: string, type: string) {
  downloadBlob(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }), name)
}

/** Runs one slow job at a time and keeps its error message. */
export function useJob() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (job: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await job()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

/** Choose files with the button or by dropping them. */
export function FileDrop({ accept, multiple, label, onFiles, children }: {
  accept: string
  multiple?: boolean
  label: string
  onFiles: (files: File[]) => void
  children?: ReactNode
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const give = (list: FileList | null) => {
    const files = [...(list ?? [])]
    if (files.length) onFiles(multiple ? files : files.slice(0, 1))
  }
  return (
    <div
      className={cn('flex shrink-0 flex-wrap items-center gap-3 rounded-lg border-2 border-dashed p-4', over && 'border-blue-500 bg-muted/40')}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); give(e.dataTransfer.files) }}
    >
      <Button variant="outline" size="sm" onClick={() => ref.current?.click()}>
        <FileUp className="h-4 w-4" />
        {label}
      </Button>
      <span className="text-sm text-muted-foreground">{children ?? 'or drop here'}</span>
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => { give(e.target.files); e.target.value = '' }}
      />
    </div>
  )
}

/** Moves one item by `step` places, staying within the list. */
export function move<T>(list: T[], index: number, step: number): T[] {
  const to = index + step
  if (to < 0 || to >= list.length) return list
  const result = [...list]
  result.splice(to, 0, ...result.splice(index, 1))
  return result
}
