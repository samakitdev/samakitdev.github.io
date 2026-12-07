import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { baseName, isProtected, lockPdf, type Allowed, type NamedFile } from '@/utils/pdf'
import { Button } from './ui/button'
import { downloadBytes, FileDrop, readFile, useJob } from './pdfShared'
import { ErrorText, fieldClass, ToolPage } from './shared'

const CHOICES: { key: keyof Allowed; label: string }[] = [
  { key: 'printing', label: 'Allow printing' },
  { key: 'copying', label: 'Allow copying text' },
  { key: 'editing', label: 'Allow editing and comments' },
]

export default function PdfLock() {
  const [file, setFile] = useState<NamedFile | null>(null)
  // Never saved: the passwords live only while the page is open.
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [shown, setShown] = useState(false)
  const [allowed, setAllowed] = useState<Allowed>({ printing: true, copying: true, editing: true })
  const [done, setDone] = useState(false)
  const { busy, error, run } = useJob()
  const mismatch = repeat !== '' && repeat !== password

  const open = ([picked]: File[]) => run(async () => {
    setFile(null)
    setDone(false)
    const named = await readFile(picked)
    if (await isProtected(named)) throw new Error(`${named.name} is already protected. Use Unlock PDF first.`)
    setFile(named)
  })

  const lock = (e: React.FormEvent) => {
    e.preventDefault()
    if (!file || password !== repeat) return
    setDone(false)
    void run(async () => {
      downloadBytes(await lockPdf(file, password, allowed), `${baseName(file.name)}-locked.pdf`, 'application/pdf')
      setDone(true)
    })
  }

  const field = (label: string, value: string, set: (v: string) => void) => (
    <input
      aria-label={label}
      type={shown ? 'text' : 'password'}
      autoComplete="new-password"
      placeholder={label}
      className={`${fieldClass} w-64 max-w-full`}
      value={value}
      onChange={(e) => { set(e.target.value); setDone(false) }}
    />
  )

  return (
    <ToolPage title="Lock PDF" subtitle="Protect a PDF with a password">
      <FileDrop accept=".pdf" label="Choose PDF" onFiles={open}>{file ? file.name : 'or drop here'}</FileDrop>
      <form onSubmit={lock} className="flex shrink-0 flex-col items-start gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {field('Password', password, setPassword)}
          {field('Repeat password', repeat, setRepeat)}
          <Button type="button" variant="ghost" size="icon" aria-label={shown ? 'Hide passwords' : 'Show passwords'} onClick={() => setShown(!shown)}>
            {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        {mismatch && <p role="status" className="text-sm text-destructive">The passwords do not match.</p>}
        <div className="flex flex-wrap gap-4 text-sm">
          {CHOICES.map(({ key, label }) => (
            <label key={key} className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4" checked={allowed[key]} onChange={(e) => setAllowed({ ...allowed, [key]: e.target.checked })} />
              {label}
            </label>
          ))}
        </div>
        <Button type="submit" disabled={busy || !file || !password || password !== repeat}>
          <LockKeyhole className="h-4 w-4" />
          {busy ? 'Working…' : 'Lock and download'}
        </Button>
      </form>
      <ErrorText>{error}</ErrorText>
      {done && <p role="status" className="text-sm text-green-600 dark:text-green-400">Locked copy downloaded. Keep the password safe: it cannot be recovered.</p>}
    </ToolPage>
  )
}
