import { useState, useCallback, useEffect } from 'react'
import { Fingerprint, Copy, Loader2, CheckCircle2, XCircle, KeyRound, FileText } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { sign, verify, type SecretEncoding, type SigAlgorithm } from '@/utils/signature'
import SecureContextNotice from './SecureContextNotice'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { Separator } from './ui/separator'
import { cn } from '@/lib/utils'

function algLabel(a: SigAlgorithm) {
  return a === 'rsa' ? 'RS256 (RSA)' : a === 'ecdsa' ? 'ECDSA (P-256/384/521)' : 'HS256 (HMAC)'
}

const ENCODINGS: { value: SecretEncoding; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'base64', label: 'Base64' },
  { value: 'hex', label: 'Hex' },
]

export default function SignatureTool() {
  const [algorithm, setAlgorithm] = useState<SigAlgorithm>('ecdsa')
  const [message, setMessage] = useState('')
  const [signKey, setSignKey] = useState('')
  const [verifyKey, setVerifyKey] = useState('')
  const [signature, setSignature] = useState('')
  const [verifySig, setVerifySig] = useState('')
  const [signing, setSigning] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null)
  const [signError, setSignError] = useState<string | null>(null)
  const [verifyError, setVerifyError] = useState<string | null>(null)
  const [encoding, setEncoding] = useState<SecretEncoding>('text')

  // A result only describes the inputs that produced it.
  useEffect(() => {
    setSignature('')
    setSignError(null)
  }, [message, signKey, algorithm, encoding])
  useEffect(() => {
    setVerifyResult(null)
    setVerifyError(null)
  }, [message, verifyKey, verifySig, algorithm, encoding])

  // A text secret keeps its spaces; only the newline a paste tends to add is dropped.
  const prepareKey = useCallback(
    (key: string) => (algorithm === 'hmac' && encoding === 'text' ? key.replace(/[\r\n]+$/, '') : key.trim()),
    [algorithm, encoding]
  )

  const handleSign = useCallback(async () => {
    if (!message || !signKey.trim()) return
    setSigning(true)
    setSignError(null)
    try {
      const sig = await sign(message, prepareKey(signKey), algorithm, encoding)
      setSignature(sig)
    } catch (e) {
      setSignError((e as Error).message)
      setSignature('')
    } finally {
      setSigning(false)
    }
  }, [message, signKey, algorithm, encoding, prepareKey])

  const handleVerify = useCallback(async () => {
    if (!message || !verifyKey.trim() || !verifySig.trim()) return
    setVerifying(true)
    setVerifyError(null)
    try {
      const ok = await verify(message, verifySig.trim(), prepareKey(verifyKey), algorithm, encoding)
      setVerifyResult(ok)
    } catch (e) {
      setVerifyError((e as Error).message)
      setVerifyResult(null)
    } finally {
      setVerifying(false)
    }
  }, [message, verifyKey, verifySig, algorithm, encoding, prepareKey])

  const isAsymmetric = algorithm === 'rsa' || algorithm === 'ecdsa'
  const signKeyLabel = isAsymmetric ? 'Private Key (PEM)' : 'HMAC Secret'
  const verifyKeyLabel = isAsymmetric ? 'Public Key (PEM)' : 'HMAC Secret'

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Signature Tool</h1>
        <p className="text-sm text-muted-foreground">Sign and verify messages with RSA, ECDSA, or HMAC keys</p>
      </div>

      <SecureContextNotice />

      <div className="flex shrink-0 items-center gap-4 flex-wrap">
        <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
          {(['ecdsa', 'rsa', 'hmac'] as SigAlgorithm[]).map((a) => (
            <button
              key={a}
              className={cn('px-3 py-1 text-sm rounded-sm', algorithm === a && 'bg-muted font-medium')}
              onClick={() => setAlgorithm(a)}
            >
              {algLabel(a)}
            </button>
          ))}
        </div>
        {algorithm === 'hmac' && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <span>Secret is:</span>
            <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
              {ENCODINGS.map((e) => (
                <button
                  key={e.value}
                  className={cn('px-2 py-0.5 text-xs rounded-sm', encoding === e.value && 'bg-muted font-medium')}
                  onClick={() => setEncoding(e.value)}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 md:min-h-0">
        <div className="md:h-full grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left column */}
          <div className="flex flex-col gap-4 min-h-0">
            <Card className="flex flex-col flex-1 min-h-[14rem] md:min-h-0">
              <CardHeader className="pb-2 shrink-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <KeyRound className="h-4 w-4" />
                  {signKeyLabel}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4 pt-0">
                <Textarea
                  placeholder={`Paste ${signKeyLabel} to sign...`}
                  className="h-full w-full resize-none font-mono text-xs"
                  value={signKey}
                  onChange={(e) => setSignKey(e.target.value)}
                />
              </CardContent>
            </Card>

            <Card className="flex flex-col flex-1 min-h-[14rem] md:min-h-0">
              <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
                <CardTitle className="text-base">Message</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4 pt-0">
                <Textarea
                  placeholder="Enter the message..."
                  className="h-full w-full resize-none font-mono text-sm"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-4 min-h-0">
            {/* Sign section */}
            <Card className="flex flex-col flex-1 min-h-[14rem] md:min-h-0">
              <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <Fingerprint className="h-4 w-4" />
                  Sign
                </CardTitle>
                <Button size="sm" onClick={handleSign} disabled={signing || !message || !signKey.trim()}>
                  {signing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
                  {signing ? 'Signing...' : 'Sign'}
                </Button>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-2">
                {signError ? (
                  <Badge variant="destructive" className="shrink-0">{signError}</Badge>
                ) : null}
                <div className="flex-1 min-h-0 flex gap-2">
                  <Textarea
                    readOnly
                    placeholder="Signature will appear here..."
                    className="flex-1 w-full resize-none font-mono text-sm"
                    value={signature}
                  />
                  {signature && (
                    <Button variant="outline" size="sm" className="shrink-0" onClick={() => copyText(signature)}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Separator className="shrink-0" />

            {/* Verify section */}
            <Card className="flex flex-col flex-1 min-h-[14rem] md:min-h-0">
              <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Verify
                </CardTitle>
                <Button size="sm" onClick={handleVerify} disabled={verifying || !message || !verifyKey.trim() || !verifySig.trim()}>
                  {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {verifying ? 'Verifying...' : 'Verify'}
                </Button>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-3">
                <Textarea
                  placeholder={isAsymmetric ? `Paste ${verifyKeyLabel}...` : 'Paste HMAC secret...'}
                  className="h-20 shrink-0 w-full resize-none font-mono text-xs"
                  value={verifyKey}
                  onChange={(e) => setVerifyKey(e.target.value)}
                />
                <Textarea
                  placeholder="Paste base64 signature..."
                  className="flex-1 w-full resize-none font-mono text-sm"
                  value={verifySig}
                  onChange={(e) => setVerifySig(e.target.value)}
                />
                {verifyResult !== null && (
                  <div className={cn('flex items-center gap-2 text-sm shrink-0', verifyResult ? 'text-green-600' : 'text-destructive')}>
                    {verifyResult ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {verifyResult ? 'Signature is valid ✓' : 'Signature is invalid ✗'}
                  </div>
                )}
                {verifyError && (
                  <Badge variant="destructive" className="shrink-0">{verifyError}</Badge>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
