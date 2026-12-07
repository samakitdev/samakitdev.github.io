import { useState, useCallback, useRef } from 'react'
import { FileUp, Download, ArrowRight, Loader2, Trash2 } from 'lucide-react'
import { downloadBlob, takeFile } from '@/lib/files'
import { htmlToText } from '@/utils/htmlToText'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { ScrollArea } from './ui/scroll-area'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select'

type Format = 'pdf' | 'docx' | 'txt' | 'html'
const formats: { value: Format; label: string; ext: string }[] = [
  { value: 'pdf', label: 'PDF', ext: '.pdf' },
  { value: 'docx', label: 'DOCX', ext: '.docx' },
  { value: 'txt', label: 'Text', ext: '.txt' },
  { value: 'html', label: 'HTML', ext: '.html' },
]

function getAccept(from: Format) {
  const f = formats.find((x) => x.value === from)
  return f ? f.ext : ''
}

async function extractText(file: File, from: Format): Promise<string> {
  const buffer = await file.arrayBuffer()
  if (from === 'docx') {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ arrayBuffer: buffer })
    return result.value
  }
  if (from === 'pdf') {
    const pdfjsLib = await import('pdfjs-dist')
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
    let text = ''
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      text += (content.items as { str: string }[]).map((item) => item.str ?? '').join(' ') + '\n\n'
    }
    return text
  }
  if (from === 'html') return htmlToText(await file.text())
  return await file.text()
}

async function convertToFormat(text: string, to: Format): Promise<{ blob: Blob; ext: string }> {
  if (to === 'txt') {
    return { blob: new Blob([text], { type: 'text/plain' }), ext: '.txt' }
  }
  if (to === 'html') {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Converted</title></head><body><pre>${escapeHtml(text)}</pre></body></html>`
    return { blob: new Blob([html], { type: 'text/html' }), ext: '.html' }
  }
  if (to === 'docx') {
    const { Document, Packer, Paragraph, TextRun } = await import('docx')
    const doc = new Document({
      sections: [{
        children: text.split('\n').filter(Boolean).map((para) =>
          new Paragraph({
            spacing: { after: 200 },
            children: [new TextRun(para)],
          })
        ),
      }],
    })
    const blob = await Packer.toBlob(doc)
    return { blob, ext: '.docx' }
  }
  if (to === 'pdf') {
    const { default: jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    const lines = doc.splitTextToSize(text, 180)
    let y = 20
    for (const line of lines) {
      if (y > 280) { doc.addPage(); y = 20 }
      doc.text(line, 15, y)
      y += 7
    }
    return { blob: doc.output('blob'), ext: '.pdf' }
  }
  return { blob: new Blob([text], { type: 'text/plain' }), ext: '.txt' }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function FormatSelect({ value, onChange }: { value: Format; onChange: (v: Format) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Format)}>
      <SelectTrigger className="w-28">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {formats.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default function DocConverter() {
  const [from, setFrom] = useState<Format>('docx')
  const [to, setTo] = useState<Format>('pdf')
  const [file, setFile] = useState<File | null>(null)
  const [converting, setConverting] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [outputName, setOutputName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = takeFile(e)
    if (!f) return
    setFile(f)
    setPreview(null)
    setOutputBlob(null)
    setError(null)
  }, [])

  const handleConvert = useCallback(async () => {
    if (!file) return
    setConverting(true)
    setError(null)
    setPreview(null)
    setOutputBlob(null)
    try {
      const name = file.name.replace(/\.[^.]+$/, '')
      const text = await extractText(file, from)
      // HTML to HTML keeps the markup; every other target gets the extracted text.
      const { blob, ext } = from === 'html' && to === 'html'
        ? { blob: new Blob([await file.text()], { type: 'text/html' }), ext: '.html' }
        : await convertToFormat(text, to)
      setOutputBlob(blob)
      setOutputName(`${name}${ext}`)
      setPreview(text.slice(0, 2000))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setConverting(false)
    }
  }, [file, from, to])

  const handleClear = useCallback(() => {
    setFile(null)
    setPreview(null)
    setOutputBlob(null)
    setError(null)
  }, [])

  const handleDownload = useCallback(() => {
    if (!outputBlob) return
    downloadBlob(outputBlob, outputName)
  }, [outputBlob, outputName])

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Document Converter</h1>
        <p className="text-sm text-muted-foreground">Convert between document formats</p>
      </div>

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-sm text-muted-foreground">From:</label>
            <FormatSelect value={from} onChange={(v) => { setFrom(v); setFile(null); setPreview(null); setOutputBlob(null); setError(null) }} />
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-sm text-muted-foreground">To:</label>
            <FormatSelect value={to} onChange={(v) => { setTo(v); setPreview(null); setOutputBlob(null); setError(null) }} />
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleClear}>
          <Trash2 className="h-4 w-4" />
          Clear
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Input</CardTitle>
            <Button variant="outline" size="sm" type="button" onClick={() => fileRef.current?.click()}>
              <FileUp className="h-4 w-4" />
              Choose {formats.find((f) => f.value === from)?.label}
            </Button>
            <input ref={fileRef} type="file" accept={getAccept(from)} onChange={handleFile} className="hidden" />
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col items-center justify-center">
            {!file ? (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <FileUp className="h-10 w-10" />
                <p className="text-sm">Select a {formats.find((f) => f.value === from)?.label} file</p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center gap-3">
                <Badge variant="secondary" className="text-sm py-1 px-3">
                  {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </Badge>
                {from === 'txt' && (
                  <pre className="w-full flex-1 min-h-0 rounded-md border bg-muted/30 p-3 text-sm overflow-auto max-h-60">
                    {preview || 'Click Convert to see preview'}
                  </pre>
                )}
                <Button size="lg" onClick={handleConvert} disabled={converting || !file}>
                  {converting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  {converting ? 'Converting...' : 'Convert'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">Output</CardTitle>
            {outputBlob && (
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4" />
                Download {outputName}
              </Button>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col">
            {error ? (
              <div className="flex items-center justify-center h-full">
                <Badge variant="destructive" className="text-sm">{error}</Badge>
              </div>
            ) : preview ? (
              <ScrollArea className="flex-1 rounded-md border bg-muted/30 p-3">
                <pre className="text-sm whitespace-pre-wrap font-sans">{preview}{preview.length >= 2000 ? '\n\n... (truncated)' : ''}</pre>
              </ScrollArea>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                {file ? 'Click Convert to generate output' : 'Select a file to begin'}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
