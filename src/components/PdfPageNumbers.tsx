import { useCallback, useState } from 'react'
import { Download } from 'lucide-react'
import { usePdfPreview } from '@/hooks/usePdfPreview'
import { baseName, type NamedFile } from '@/utils/pdf'
import { addPageNumbers, NUMBER_FORMATS, type NumberOptions } from '@/utils/pdfStamp'
import { Button } from './ui/button'
import PagePreview from './PagePreview'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, Segmented, ToolPage } from './shared'

export default function PdfPageNumbers() {
  const [file, setFile] = useState<NamedFile | null>(null)
  const [page, setPage] = useState(0)
  const [options, setOptions] = useState<NumberOptions>({ format: 'n', vertical: 'bottom', horizontal: 'center', start: 1, skip: 0, size: 11 })
  const { error: openError, run } = useJob()
  const set = (change: Partial<NumberOptions>) => setOptions((o) => ({ ...o, ...change }))

  const build = useCallback(() => addPageNumbers(file!, options), [file, options])
  const { image, bytes, error } = usePdfPreview(file ? build : null, page)

  const open = ([picked]: File[]) => run(async () => {
    setPage(0)
    setFile(await readFile(picked))
  })

  const number = (label: string, value: number, min: number, key: 'start' | 'skip' | 'size') => (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <input type="number" min={min} className={`${fieldClass} w-20`} value={value} onChange={(e) => set({ [key]: Math.max(min, Math.floor(Number(e.target.value)) || min) })} />
    </label>
  )

  return (
    <ToolPage title="Add Page Numbers to PDF" subtitle="Number the pages where you want them">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <select aria-label="Number format" className={fieldClass} value={options.format} onChange={(e) => set({ format: e.target.value as NumberOptions['format'] })}>
          {Object.entries(NUMBER_FORMATS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <Segmented label="Top or bottom" value={options.vertical} onChange={(vertical) => set({ vertical })} options={[{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }]} />
        <Segmented label="Alignment" value={options.horizontal} onChange={(horizontal) => set({ horizontal })} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' }]} />
        {number('Start at', options.start, 0, 'start')}
        {number('Skip first', options.skip, 0, 'skip')}
        {number('Text size', options.size, 6, 'size')}
        <Button disabled={!bytes} onClick={() => downloadBytes(bytes!, `${baseName(file!.name)}-numbered.pdf`, 'application/pdf')}>
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
      </div>
      <ErrorText>{openError ?? error}</ErrorText>
      <PagePreview className="flex-1" url={image?.url} page={page} pageCount={image?.pageCount ?? 0} onPage={setPage} />
    </ToolPage>
  )
}
