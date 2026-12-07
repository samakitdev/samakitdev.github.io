/** Layout pieces shared by tool pages. */
import { useRef, type ReactNode } from 'react'
import { Copy, Download, FileUp } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { downloadText, takeFile } from '@/lib/files'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'

export const fieldClass = 'h-9 rounded-md border bg-background px-3 text-sm'

export function ToolPage({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 flex-wrap items-center gap-3">{children}</div>
}

export function Panes({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
      {children}
    </div>
  )
}

export function Pane({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Card className="flex flex-col min-h-0">
      <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
        <CardTitle className="text-base">{title}</CardTitle>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col gap-2 p-4 pt-0">{children}</CardContent>
    </Card>
  )
}

export function Segmented<T extends string>({
  label, options, value, onChange,
}: {
  label: string
  options: { value: T; label: ReactNode; title?: string }[] // set `title` when the label is an icon
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
      {options.map((option) => (
        <button
          key={option.value}
          aria-pressed={value === option.value}
          aria-label={option.title}
          title={option.title}
          className={cn('px-3 py-1 text-sm rounded-sm', value === option.value && 'bg-muted font-medium')}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function UploadButton({ accept, onFile }: { accept: string; onFile: (file: File) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => ref.current?.click()}>
        <FileUp className="h-4 w-4" />
        Upload
      </Button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = takeFile(e)
          if (file) onFile(file)
        }}
      />
    </>
  )
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  return (
    <Button variant="outline" size="sm" onClick={() => copyText(text)}>
      <Copy className="h-4 w-4" />
      {label}
    </Button>
  )
}

export function InputArea({ label, value, onChange, placeholder }: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <Textarea
      aria-label={label}
      placeholder={placeholder}
      spellCheck={false}
      className="flex-1 w-full resize-none font-mono text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null
  return <p role="alert" className="shrink-0 text-sm text-destructive break-words">{children}</p>
}

/** Read-only result with Copy and, when given a file name, Download. */
export function OutputPane({ title = 'Output', value, error, fileName, placeholder = 'The result appears here', actions, children }: {
  title?: string
  value: string
  error?: string | null
  fileName?: string
  placeholder?: string
  actions?: ReactNode
  children?: ReactNode
}) {
  return (
    <Pane
      title={title}
      actions={
        <>
          {actions}
          {value && <CopyButton text={value} />}
          {value && fileName && (
            <Button variant="outline" size="sm" onClick={() => downloadText(value, fileName)}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          )}
        </>
      }
    >
      <Textarea
        aria-label={title}
        readOnly
        spellCheck={false}
        placeholder={placeholder}
        className="flex-1 w-full resize-none font-mono text-sm bg-muted/30"
        value={value}
      />
      <ErrorText>{error}</ErrorText>
      {children}
    </Pane>
  )
}

/** A list of labelled values, each with its own copy button. */
export function Rows({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="divide-y rounded-md border">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex items-start gap-3 p-2 text-sm">
          <dt className="w-36 shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono">{value || '—'}</dd>
          <button aria-label={`Copy ${label}`} className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => copyText(value)}>
            <Copy className="h-4 w-4" />
          </button>
        </div>
      ))}
    </dl>
  )
}
