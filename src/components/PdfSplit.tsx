import { useState } from 'react'
import { Download } from 'lucide-react'
import { baseName, loadPdf, parseRanges, splitPdf, zipFiles, type NamedFile } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage } from './shared'

type Mode = 'extract' | 'ranges' | 'every'

const HELP: Record<Mode, string> = {
  extract: 'The listed pages are saved together in one PDF.',
  ranges: 'Each comma-separated part becomes its own PDF, downloaded as a ZIP.',
  every: 'Every page becomes its own PDF, downloaded as a ZIP.',
}

export default function PdfSplit() {
  const [file, setFile] = useState<(NamedFile & { pages: number }) | null>(null)
  const [mode, setMode] = useState<Mode>('extract')
  const [ranges, setRanges] = useState('')
  const { busy, error, run } = useJob()

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    const named = await readFile(picked)
    setFile({ ...named, pages: (await loadPdf(named)).getPageCount() })
  })

  const split = () => run(async () => {
    if (!file) return
    const parts = mode === 'every'
      ? Array.from({ length: file.pages }, (_, i) => [i])
      : parseRanges(ranges, file.pages)
    const groups = mode === 'extract' ? [parts.flat()] : parts
    const results = await splitPdf(file, groups)
    const name = baseName(file.name)
    if (mode === 'extract') return downloadBytes(results[0], `${name}-pages.pdf`, 'application/pdf')
    const digits = String(results.length).length
    const named = results.map((bytes, i) => ({ name: `${name}-${String(i + 1).padStart(digits, '0')}.pdf`, bytes }))
    downloadBytes(zipFiles(named), `${name}-split.zip`, 'application/zip')
  })

  return (
    <ToolPage title="Split PDF" subtitle="Extract pages or break a PDF into several files">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>
        {file ? `${file.name} · ${file.pages} ${file.pages === 1 ? 'page' : 'pages'}` : 'or drop here'}
      </FileDrop>
      <Segmented
        label="How to split"
        value={mode}
        onChange={setMode}
        options={[{ value: 'extract', label: 'Extract pages' }, { value: 'ranges', label: 'Split by ranges' }, { value: 'every', label: 'Every page' }]}
      />
      {mode !== 'every' && (
        <label className="flex shrink-0 flex-col gap-1 text-sm">
          Pages
          <input className={`${fieldClass} max-w-md font-mono`} placeholder="1-3, 5, 8-" value={ranges} onChange={(e) => setRanges(e.target.value)} />
        </label>
      )}
      <p className="shrink-0 text-sm text-muted-foreground">{HELP[mode]}</p>
      <ErrorText>{error}</ErrorText>
      <div className="shrink-0">
        <Button disabled={busy || !file || (mode !== 'every' && !ranges.trim())} onClick={split}>
          <Download className="h-4 w-4" />
          {busy ? 'Working…' : 'Split and download'}
        </Button>
      </div>
    </ToolPage>
  )
}
