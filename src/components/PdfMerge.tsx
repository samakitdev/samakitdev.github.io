import { useState } from 'react'
import { ArrowDown, ArrowUp, Combine, X } from 'lucide-react'
import { loadPdf, mergePdfs, type NamedFile } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, move, readFile, useJob } from './pdfShared'
import { ErrorText, ToolPage } from './shared'

type Item = NamedFile & { id: number; pages: number }
let nextId = 0

export default function PdfMerge() {
  const [items, setItems] = useState<Item[]>([])
  const { busy, error, run } = useJob()

  const add = (files: File[]) => run(async () => {
    // Each file is added as it is read, so one bad file does not lose the others.
    const failures: string[] = []
    for (const file of files) {
      try {
        const named = await readFile(file)
        const pages = (await loadPdf(named)).getPageCount()
        setItems((list) => [...list, { ...named, id: nextId++, pages }])
      } catch (e) {
        failures.push((e as Error).message)
      }
    }
    if (failures.length) throw new Error(failures.join(' '))
  })

  return (
    <ToolPage title="Merge PDF" subtitle="Combine several PDF files into one">
      <FileDrop accept=".pdf" multiple label="Add PDFs" onFiles={add} />
      <ErrorText>{error}</ErrorText>
      <ol className="flex-1 space-y-2 md:min-h-0 md:overflow-auto">
        {items.map((item, i) => (
          <li key={item.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
            <span className="w-6 shrink-0 text-muted-foreground">{i + 1}.</span>
            <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
            <span className="shrink-0 text-muted-foreground">{item.pages} {item.pages === 1 ? 'page' : 'pages'}</span>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move ${item.name} up`} disabled={i === 0} onClick={() => setItems(move(items, i, -1))}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move ${item.name} down`} disabled={i === items.length - 1} onClick={() => setItems(move(items, i, 1))}>
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Remove ${item.name}`} onClick={() => setItems(items.filter((x) => x.id !== item.id))}>
              <X className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ol>
      <div className="shrink-0">
        <Button disabled={busy || items.length < 2} onClick={() => run(async () => downloadBytes(await mergePdfs(items), 'merged.pdf', 'application/pdf'))}>
          <Combine className="h-4 w-4" />
          {busy ? 'Working…' : 'Merge and download'}
        </Button>
        {items.length < 2 && <span className="ml-3 text-sm text-muted-foreground">Add at least two files</span>}
      </div>
    </ToolPage>
  )
}
