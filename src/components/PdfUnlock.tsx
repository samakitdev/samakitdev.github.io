import { useState } from 'react'
import { Eye, EyeOff, LockOpen } from 'lucide-react'
import { baseName, isProtected, unlockPdf, type NamedFile } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, ToolPage } from './shared'

export default function PdfUnlock() {
  const [file, setFile] = useState<(NamedFile & { locked: boolean }) | null>(null)
  // Never saved: it lives only while the page is open.
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [done, setDone] = useState(false)
  const { busy, error, run } = useJob()

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    setPassword('')
    setDone(false)
    const named = await readFile(picked)
    setFile({ ...named, locked: await isProtected(named) })
  })

  const unlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setDone(false)
    void run(async () => {
      downloadBytes(await unlockPdf(file, password), `${baseName(file.name)}-unlocked.pdf`, 'application/pdf')
      setDone(true)
    })
  }

  return (
    <ToolPage title="Unlock PDF" subtitle="Remove the password from a PDF you can open">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      {file && !file.locked && <p role="status" className="text-sm">This PDF has no password or restrictions.</p>}
      {file?.locked && (
        <form onSubmit={unlock} className="flex shrink-0 flex-wrap items-center gap-2">
          <input
            aria-label="PDF password"
            type={shown ? 'text' : 'password'}
            autoComplete="off"
            placeholder="Password"
            className={`${fieldClass} w-64 max-w-full`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="button" variant="ghost" size="icon" aria-label={shown ? 'Hide password' : 'Show password'} onClick={() => setShown(!shown)}>
            {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button type="submit" disabled={busy}>
            <LockOpen className="h-4 w-4" />
            {busy ? 'Working…' : 'Unlock and download'}
          </Button>
        </form>
      )}
      <ErrorText>{error}</ErrorText>
      {done && <p role="status" className="text-sm text-green-600 dark:text-green-400">Unlocked copy downloaded. Your original is unchanged.</p>}
    </ToolPage>
  )
}
