import { useCallback, useState } from 'react'
import { Download } from 'lucide-react'
import { usePdfPreview } from '@/hooks/usePdfPreview'
import { openPdf, type FieldBox } from '@/lib/pdfRender'
import { baseName, type NamedFile } from '@/utils/pdf'
import { fillForm, readForm, type Field, type Form, type Values } from '@/utils/pdfForm'
import { Button } from './ui/button'
import PagePreview from './PagePreview'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, ToolPage } from './shared'

type Boxes = (FieldBox & { page: number })[]

async function findBoxes(file: NamedFile): Promise<Boxes> {
  const pdf = await openPdf(file.name, file.bytes)
  try {
    const boxes: Boxes = []
    for (let page = 0; page < pdf.pageCount; page++) {
      boxes.push(...(await pdf.fieldBoxes(page)).map((box) => ({ ...box, page })))
    }
    return boxes
  } finally {
    pdf.close()
  }
}

function Control({ field, value, onChange, onFocus }: {
  field: Field
  value: Field['value']
  onChange: (value: Field['value']) => void
  onFocus: () => void
}) {
  const common = { onFocus, 'aria-label': field.name }
  if (field.kind === 'checkbox') {
    return <input {...common} type="checkbox" className="h-4 w-4" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
  }
  if (field.kind === 'radio') {
    return (
      <div className="flex flex-wrap gap-3">
        {field.options.map((option) => (
          <label key={option} className="flex items-center gap-1 text-sm">
            <input type="radio" name={field.name} checked={value === option} onFocus={onFocus} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
    )
  }
  if (field.kind === 'dropdown' || field.kind === 'list') {
    const multiple = field.kind === 'list'
    return (
      <select
        {...common}
        multiple={multiple}
        className={multiple ? 'w-full rounded-md border bg-background p-1 text-sm' : `${fieldClass} w-full`}
        value={value as string | string[]}
        onChange={(e) => onChange(multiple ? [...e.target.selectedOptions].map((o) => o.value) : e.target.value)}
      >
        {!multiple && <option value="">—</option>}
        {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    )
  }
  return field.multiline ? (
    <textarea {...common} rows={3} maxLength={field.maxLength} className="w-full rounded-md border bg-background p-2 text-sm" value={String(value)} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <input {...common} maxLength={field.maxLength} className={`${fieldClass} w-full`} value={String(value)} onChange={(e) => onChange(e.target.value)} />
  )
}

export default function PdfFillForm() {
  const [file, setFile] = useState<NamedFile | null>(null)
  const [form, setForm] = useState<Form | null>(null)
  const [boxes, setBoxes] = useState<Boxes>([])
  const [values, setValues] = useState<Values>({})
  const [page, setPage] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const [flatten, setFlatten] = useState(false)
  const { busy, error: jobError, run } = useJob()

  // The preview stays unflattened: it looks the same, and flattening is slower.
  const build = useCallback(() => fillForm(file!, values, false), [file, values])
  const { image, error } = usePdfPreview(file ? build : null, page)

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    setForm(null)
    setValues({})
    setActive(null)
    setPage(0)
    const named = await readFile(picked)
    setForm(await readForm(named))
    setBoxes(await findBoxes(named))
    setFile(named)
  })

  const focus = (name: string) => {
    setActive(name)
    const box = boxes.find((b) => b.name === name)
    if (box) setPage(box.page)
  }

  return (
    <ToolPage title="Fill PDF Form" subtitle="Type into a PDF form and download it">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      <ErrorText>{jobError ?? error}</ErrorText>
      {form?.xfa && (
        <p role="status" className="shrink-0 text-sm text-amber-700 dark:text-amber-400">
          This file contains an Adobe XFA form. It may not fill correctly here; check the result.
        </p>
      )}
      {form && !form.fields.length && <p role="status" className="text-sm">This PDF has no fields to fill in.</p>}
      <div className="grid flex-1 grid-cols-1 gap-4 md:min-h-0 lg:grid-cols-[24rem_1fr]">
        <div className="flex flex-col gap-3 lg:min-h-0">
          {file && form && form.fields.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Button
                disabled={busy || Boolean(error)}
                onClick={() => run(async () => downloadBytes(await fillForm(file, values, flatten), `${baseName(file.name)}-filled.pdf`, 'application/pdf'))}
              >
                <Download className="h-4 w-4" />
                {busy ? 'Working…' : 'Download PDF'}
              </Button>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} />
                Flatten (no further editing)
              </label>
            </div>
          )}
          <div className="max-h-96 space-y-3 overflow-auto pr-1 lg:max-h-none lg:min-h-0 lg:flex-1">
            {file && form?.fields.map((field) => (
              <div key={field.name} className="space-y-1">
                <p className="break-all text-xs text-muted-foreground">{field.name}</p>
                <Control
                  field={field}
                  value={values[field.name] ?? field.value}
                  onFocus={() => focus(field.name)}
                  onChange={(value) => setValues((all) => ({ ...all, [field.name]: value }))}
                />
              </div>
            ))}
          </div>
        </div>
        <PagePreview className="min-h-96" url={image?.url} page={page} pageCount={image?.pageCount ?? 0} onPage={setPage}>
          {boxes.filter((b) => b.page === page && b.name === active).map((b, i) => (
            <div
              key={i}
              aria-hidden
              className="pointer-events-none absolute rounded-sm ring-2 ring-blue-500"
              style={{ left: `${b.left * 100}%`, top: `${b.top * 100}%`, width: `${b.width * 100}%`, height: `${b.height * 100}%` }}
            />
          ))}
        </PagePreview>
      </div>
    </ToolPage>
  )
}
