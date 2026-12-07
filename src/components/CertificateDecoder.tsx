import { useEffect, useMemo, useState } from 'react'
import { attempt } from '@/utils/attempt'
import { decodeCertificates, type Certificate } from '@/utils/certificate'
import { Badge } from './ui/badge'
import SecureContextNotice from './SecureContextNotice'
import { ErrorText, InputArea, Pane, Panes, Rows, ToolPage, UploadButton } from './shared'

async function fingerprint(algorithm: string, der: Uint8Array<ArrayBuffer>): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest(algorithm, der))
  return [...digest].map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':')
}

function status({ notBefore, notAfter }: Certificate) {
  const now = Date.now()
  const days = (ms: number) => Math.floor(ms / 86_400_000)
  if (now < notBefore.getTime()) return { text: 'Not valid yet', bad: true }
  if (now > notAfter.getTime()) return { text: `Expired ${days(now - notAfter.getTime())} days ago`, bad: true }
  return { text: `Valid, expires in ${days(notAfter.getTime() - now)} days`, bad: false }
}

function Details({ certificate }: { certificate: Certificate }) {
  const [prints, setPrints] = useState<{ label: string; value: string }[]>([])

  useEffect(() => {
    if (!globalThis.crypto?.subtle) return
    let stale = false
    Promise.all([fingerprint('SHA-256', certificate.der), fingerprint('SHA-1', certificate.der)]).then(([a, b]) => {
      if (!stale) setPrints([{ label: 'SHA-256 fingerprint', value: a }, { label: 'SHA-1 fingerprint', value: b }])
    })
    return () => { stale = true }
  }, [certificate])

  const { text, bad } = status(certificate)
  const names = certificate.alternativeNames
  return (
    <div className="mb-4 space-y-2">
      <Badge variant={bad ? 'destructive' : 'secondary'}>{text}</Badge>
      <Rows
        rows={[
          ...certificate.rows,
          { label: 'Valid from', value: certificate.notBefore.toUTCString() },
          { label: 'Valid until', value: certificate.notAfter.toUTCString() },
          ...(names.length ? [{ label: 'Alternative names', value: names.join('\n') }] : []),
          ...prints,
        ]}
      />
    </div>
  )
}

export default function CertificateDecoder() {
  // A text box cannot hold a binary DER file, so its bytes are kept beside it.
  const [input, setInput] = useState('')
  const [binary, setBinary] = useState<Uint8Array<ArrayBuffer> | null>(null)

  const { value, error } = useMemo(
    () => attempt(binary ? 'file' : input, () => decodeCertificates(binary ?? input)),
    [input, binary],
  )

  const openFile = async (file: File) => {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const der = bytes[0] === 0x30
    setBinary(der ? bytes : null)
    setInput(der ? '' : new TextDecoder().decode(bytes))
  }

  return (
    <ToolPage title="Certificate Decoder" subtitle="Read the names, dates and issuer of an X.509 certificate">
      <SecureContextNotice />
      <Panes>
        <Pane title="Certificate" actions={<UploadButton accept=".pem,.crt,.cer,.der,.txt" onFile={openFile} />}>
          <InputArea
            label="Certificate"
            value={input}
            onChange={(text) => { setInput(text); setBinary(null) }}
            placeholder={binary ? 'A DER file is loaded' : '-----BEGIN CERTIFICATE-----'}
          />
        </Pane>
        <Pane title="Details">
          <div className="flex-1 min-h-0 overflow-auto">
            <ErrorText>{error}</ErrorText>
            {value?.map((certificate, i) => <Details key={`${i}-${certificate.rows[2].value}`} certificate={certificate} />)}
            {!value && !error && (
              <p className="flex h-full items-center justify-center text-sm text-muted-foreground">Paste a certificate to read it</p>
            )}
          </div>
        </Pane>
      </Panes>
    </ToolPage>
  )
}
