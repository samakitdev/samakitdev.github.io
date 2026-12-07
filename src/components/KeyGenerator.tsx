import { useState, useCallback } from 'react'
import { Copy, Download, Loader2, FileText } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { downloadText } from '@/lib/files'
import { bytesToBase64, bytesToHex } from '@/utils/base64'
import SecureContextNotice from './SecureContextNotice'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { cn } from '@/lib/utils'

type Algorithm = 'rsa' | 'ecdsa' | 'hmac'
type RsaSize = 2048 | 4096
type EcCurve = 'P-256' | 'P-384' | 'P-521'

function algLabel(a: Algorithm) {
  return a === 'rsa' ? 'RSA' : a === 'ecdsa' ? 'ECDSA' : 'HMAC'
}

function pemWrap(label: string, der: ArrayBuffer): string {
  const b64 = bytesToBase64(der)
  const lines = b64.match(/.{1,64}/g) || []
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`
}

async function generateKeys(algorithm: Algorithm, rsaSize: RsaSize, ecCurve: EcCurve) {
  if (algorithm === 'rsa') {
      const { publicKey, privateKey } = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: rsaSize, publicExponent: new Uint8Array([0x01, 0x00, 0x01]), hash: 'SHA-256' } as RsaHashedKeyGenParams,
      true,
      ['sign', 'verify']
    )
    const [spki, pkcs8] = await Promise.all([
      crypto.subtle.exportKey('spki', publicKey),
      crypto.subtle.exportKey('pkcs8', privateKey),
    ])
    const pubPem = pemWrap('PUBLIC KEY', spki)
    const privPem = pemWrap('PRIVATE KEY', pkcs8)
    return { publicPem: pubPem, privatePem: privPem, publicB64: btoa(pubPem), privateB64: btoa(privPem) }
  }

  if (algorithm === 'ecdsa') {
      const { publicKey, privateKey } = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: ecCurve } as EcKeyGenParams,
      true,
      ['sign', 'verify']
    )
    const [spki, pkcs8] = await Promise.all([
      crypto.subtle.exportKey('spki', publicKey),
      crypto.subtle.exportKey('pkcs8', privateKey),
    ])
    const pubPem = pemWrap('PUBLIC KEY', spki)
    const privPem = pemWrap('PRIVATE KEY', pkcs8)
    return { publicPem: pubPem, privatePem: privPem, publicB64: btoa(pubPem), privateB64: btoa(privPem) }
  }

  const key = await crypto.subtle.generateKey(
    { name: 'HMAC', hash: 'SHA-256', length: 256 } as HmacKeyGenParams,
    true,
    ['sign', 'verify']
  )
  const raw = await crypto.subtle.exportKey('raw', key)
  // One secret, shown in two encodings, with no labels mixed into the value.
  const b64 = bytesToBase64(raw)
  const hex = bytesToHex(raw)
  return { publicPem: b64, privatePem: hex, publicB64: b64, privateB64: hex }
}

export default function KeyGenerator() {
  const [algorithm, setAlgorithm] = useState<Algorithm>('rsa')
  const [rsaSize, setRsaSize] = useState<RsaSize>(2048)
  const [ecCurve, setEcCurve] = useState<EcCurve>('P-256')
  const [publicPem, setPublicPem] = useState('')
  const [privatePem, setPrivatePem] = useState('')
  const [publicB64, setPublicB64] = useState('')
  const [privateB64, setPrivateB64] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState('')
  const [error, setError] = useState<string | null>(null)

  const clearKeys = useCallback(() => {
    setPublicPem('')
    setPrivatePem('')
    setPublicB64('')
    setPrivateB64('')
    setGenerated('')
    setError(null)
  }, [])

  const handleGenerate = useCallback(async () => {
    setGenerating(true)
    clearKeys()
    try {
      const result = await generateKeys(algorithm, rsaSize, ecCurve)
      setPublicPem(result.publicPem)
      setPrivatePem(result.privatePem)
      setPublicB64(result.publicB64)
      setPrivateB64(result.privateB64)
      setGenerated(algorithm === 'rsa' ? `RSA ${rsaSize}` : algorithm === 'ecdsa' ? `ECDSA ${ecCurve}` : 'HMAC 256-bit')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGenerating(false)
    }
  }, [algorithm, rsaSize, ecCurve, clearKeys])

  const isHmac = algorithm === 'hmac'

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Key Generator</h1>
        <p className="text-sm text-muted-foreground">Generate RSA, ECDSA, and HMAC keys</p>
      </div>

      <SecureContextNotice />
      {error && <Badge variant="destructive" className="shrink-0 self-start">{error}</Badge>}

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
            {(['rsa', 'ecdsa', 'hmac'] as Algorithm[]).map((a) => (
              <button
                key={a}
                className={cn('px-3 py-1 text-sm rounded-sm', algorithm === a && 'bg-muted font-medium')}
                onClick={() => { setAlgorithm(a); clearKeys() }}
              >
                {algLabel(a)}
              </button>
            ))}
          </div>

          {algorithm === 'rsa' && (
            <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
              {([2048, 4096] as RsaSize[]).map((s) => (
                <button
                  key={s}
                  className={cn('px-3 py-1 text-sm rounded-sm', rsaSize === s && 'bg-muted font-medium')}
                  onClick={() => { setRsaSize(s); clearKeys() }}
                >
                  {s} bit
                </button>
              ))}
            </div>
          )}

          {algorithm === 'ecdsa' && (
            <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
              {(['P-256', 'P-384', 'P-521'] as EcCurve[]).map((c) => (
                <button
                  key={c}
                  className={cn('px-3 py-1 text-sm rounded-sm', ecCurve === c && 'bg-muted font-medium')}
                  onClick={() => { setEcCurve(c); clearKeys() }}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        <Button size="sm" onClick={handleGenerate} disabled={generating}>
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {generating ? 'Generating...' : 'Generate'}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">{isHmac ? 'Secret (Base64)' : 'Public Key'}</CardTitle>
            {publicPem && (
              <div className="flex items-center gap-2 flex-wrap">
                {!isHmac && (
                  <Button variant="outline" size="sm" onClick={() => copyText(publicB64)} title="Base64 of the PEM text — decode with atob to see the full key">
                    <FileText className="h-4 w-4" />
                    Compact
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => copyText(publicPem)}>
                  <Copy className="h-4 w-4" />
                  {isHmac ? 'Copy' : 'Copy PEM'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => downloadText(publicPem, isHmac ? 'secret.base64.txt' : 'public.pem', 'application/octet-stream')}>
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <Textarea
              readOnly
              placeholder="Click Generate to create a key..."
              className="h-full w-full resize-none font-mono text-xs"
              value={publicPem}
            />
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
            <CardTitle className="text-base">{isHmac ? 'Same secret (hex)' : 'Private Key'}</CardTitle>
            {privatePem && (
              <div className="flex items-center gap-2 flex-wrap">
                {!isHmac && (
                  <Button variant="outline" size="sm" onClick={() => copyText(privateB64)} title="Base64 of the PEM text — decode with atob to see the full key">
                    <FileText className="h-4 w-4" />
                    Compact
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => copyText(privatePem)}>
                  <Copy className="h-4 w-4" />
                  {isHmac ? 'Copy' : 'Copy PEM'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => downloadText(privatePem, isHmac ? 'secret.hex.txt' : 'private.pem', 'application/octet-stream')}>
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0">
            <Textarea
              readOnly
              placeholder="Click Generate to create a key..."
              className="h-full w-full resize-none font-mono text-xs"
              value={privatePem}
            />
          </CardContent>
        </Card>
      </div>

      {publicPem && (
        <div className="shrink-0 text-xs text-muted-foreground">
          <Badge variant="secondary">{generated}</Badge>
        </div>
      )}
    </div>
  )
}
