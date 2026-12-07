import { useState } from 'react'
import { CheckCircle2, Copy, ShieldCheck, XCircle } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { decodeJwt, isHmac, timeClaims, timeStatus, verifyJwt, type DecodedJwt } from '@/utils/jwt'
import type { SecretEncoding } from '@/utils/signature'
import SecureContextNotice from './SecureContextNotice'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { cn } from '@/lib/utils'

const ENCODINGS: { value: SecretEncoding; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'base64', label: 'Base64' },
  { value: 'hex', label: 'Hex' },
]

const STATUS = {
  expired: 'Expired',
  'not-yet-valid': 'Not valid yet',
  current: 'Within its validity period',
}

function decode(token: string): { jwt: DecodedJwt | null; error: string | null } {
  if (!token.trim()) return { jwt: null, error: null }
  try {
    return { jwt: decodeJwt(token), error: null }
  } catch (e) {
    return { jwt: null, error: (e as Error).message }
  }
}

function JsonCard({ title, value }: { title: string; value: Record<string, unknown> | undefined }) {
  const json = value ? JSON.stringify(value, null, 2) : ''
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <Button variant="outline" size="sm" disabled={!json} onClick={() => copyText(json)} aria-label={`Copy ${title.toLowerCase()}`}>
          <Copy className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 font-mono text-xs">
          {json || `The ${title.toLowerCase()} will appear here...`}
        </pre>
      </CardContent>
    </Card>
  )
}

export default function JwtDecoder() {
  // The token and key are deliberately not saved: a live token is a credential.
  const [token, setToken] = useState('')
  const [key, setKey] = useState('')
  const [encoding, setEncoding] = useState<SecretEncoding>('text')
  const [result, setResult] = useState<{ inputs: string; valid?: boolean; error?: string } | null>(null)

  const { jwt, error } = decode(token)
  const status = jwt && timeStatus(jwt.payload)
  const hmac = isHmac(jwt?.header.alg)

  // A result only describes the inputs that produced it.
  const inputs = JSON.stringify([token, key, encoding])
  const shown = result?.inputs === inputs ? result : null

  const handleVerify = async () => {
    if (!jwt) return
    try {
      setResult({ inputs, valid: await verifyJwt(jwt, key, encoding) })
    } catch (e) {
      setResult({ inputs, error: (e as Error).message })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">JWT Decoder</h1>
        <p className="text-sm text-muted-foreground">Read a JSON Web Token and verify its signature</p>
      </div>

      <SecureContextNotice />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Token</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 p-4 pt-0">
              <Textarea
                aria-label="Token"
                placeholder="Paste a JWT..."
                spellCheck={false}
                className="h-40 resize-y break-all font-mono text-sm"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              {jwt && <p className="text-xs text-muted-foreground">Decoded, but not verified until you check the signature.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-base">{hmac ? 'Secret' : 'Public key'}</CardTitle>
              <Button size="sm" onClick={handleVerify} disabled={!jwt || !key.trim()}>
                <ShieldCheck className="h-4 w-4" />
                Verify
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 p-4 pt-0">
              {hmac && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span>Secret is:</span>
                  <div className="flex items-center gap-1 rounded-md border p-0.5">
                    {ENCODINGS.map((e) => (
                      <button
                        key={e.value}
                        className={cn('rounded-sm px-2 py-0.5 text-xs', encoding === e.value && 'bg-muted font-medium')}
                        onClick={() => setEncoding(e.value)}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <Textarea
                aria-label={hmac ? 'Secret' : 'Public key'}
                placeholder={hmac ? 'Paste the shared secret...' : 'Paste the public key: PEM, JWK or JWKS...'}
                spellCheck={false}
                className="h-28 resize-y font-mono text-xs"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
              <div role="status">
                {shown?.valid !== undefined && (
                  <div className={cn('flex items-center gap-2 text-sm', shown.valid ? 'text-green-600' : 'text-destructive')}>
                    {shown.valid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {shown.valid ? 'Signature is valid' : 'Signature is invalid'}
                  </div>
                )}
                {shown?.error && <p className="text-sm text-destructive">{shown.error}</p>}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <JsonCard title="Header" value={jwt?.header} />
          <JsonCard title="Payload" value={jwt?.payload} />
          {jwt && timeClaims(jwt.payload).length > 0 && (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-base">Times</CardTitle>
                {status && <Badge variant={status === 'current' ? 'secondary' : 'destructive'}>{STATUS[status]}</Badge>}
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                  {timeClaims(jwt.payload).map(({ claim, label, date }) => (
                    <div key={claim} className="contents">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd>{date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'long' })}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
