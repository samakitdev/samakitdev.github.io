import { useState, useCallback } from 'react'
import { Copy, Loader2, CheckCircle2, XCircle, Hash, ShieldCheck } from 'lucide-react'
import { copyText } from '@/lib/clipboard'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { cn } from '@/lib/utils'

type BcryptMode = 'hash' | 'verify'

export default function BcryptTool() {
  const [mode, setMode] = useState<BcryptMode>('hash')
  const [rounds, setRounds] = useState(10)
  const [password, setPassword] = useState('')
  const [hash, setHash] = useState('')
  const [hashRounds, setHashRounds] = useState(10)
  const [verifyHash, setVerifyHash] = useState('')
  const [working, setWorking] = useState(false)
  const [verifyResult, setVerifyResult] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleHash = useCallback(async () => {
    if (!password) return
    setWorking(true)
    setError(null)
    try {
      const bcryptjs = await import('bcryptjs')
      // The async API yields between rounds, so the spinner renders and the page stays usable.
      setHash(await bcryptjs.hash(password, rounds))
      setHashRounds(rounds)
    } catch (e) {
      setError((e as Error).message)
      setHash('')
    } finally {
      setWorking(false)
    }
  }, [password, rounds])

  const handleVerify = useCallback(async () => {
    if (!password || !verifyHash.trim()) return
    setWorking(true)
    setError(null)
    try {
      const bcryptjs = await import('bcryptjs')
      const ok = await bcryptjs.compare(password, verifyHash.trim())
      setVerifyResult(ok)
    } catch (e) {
      setError((e as Error).message)
      setVerifyResult(null)
    } finally {
      setWorking(false)
    }
  }, [password, verifyHash])

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Bcrypt Tool</h1>
        <p className="text-sm text-muted-foreground">Hash passwords and verify bcrypt hashes</p>
      </div>

      <div className="flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
            {(['hash', 'verify'] as BcryptMode[]).map((m) => (
              <button
                key={m}
                className={cn('px-3 py-1 text-sm rounded-sm', mode === m && 'bg-muted font-medium')}
                onClick={() => { setMode(m); setError(null); setVerifyResult(null) }}
              >
                {m === 'hash' ? 'Hash' : 'Verify'}
              </button>
            ))}
          </div>
          {mode === 'hash' && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
              <span>Rounds:</span>
              <div className="flex items-center gap-1 rounded-md border p-0.5 flex-wrap">
                {[4, 6, 8, 10, 12, 14].map((r) => (
                  <button
                    key={r}
                    className={cn('px-2 py-0.5 text-xs rounded-sm', rounds === r && 'bg-muted font-medium')}
                    onClick={() => setRounds(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 flex-1 auto-rows-[minmax(20rem,auto)] md:auto-rows-auto md:min-h-0">
        <Card className="flex flex-col min-h-0">
          <CardHeader className="pb-2 shrink-0">
            <CardTitle className="text-base">Password</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-3">
            <Textarea
              placeholder="Enter password..."
              className="flex-1 w-full resize-none font-mono text-sm"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setVerifyResult(null); setError(null) }}
            />
            <div className="shrink-0 text-xs text-muted-foreground">
              {password.length} characters
            </div>
            {new TextEncoder().encode(password).length > 72 && (
              <p role="alert" className="shrink-0 text-xs text-destructive">
                bcrypt uses only the first 72 bytes. Everything after that is ignored.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col min-h-0">
          {mode === 'hash' ? (
            <>
              <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <Hash className="h-4 w-4" />
                  Hash
                </CardTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button size="sm" onClick={handleHash} disabled={working || !password}>
                    {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hash className="h-4 w-4" />}
                    {working ? 'Hashing...' : 'Hash'}
                  </Button>
                  {hash && (
                    <Button variant="outline" size="sm" onClick={() => copyText(hash)}>
                      <Copy className="h-4 w-4" />
                      Copy
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-2">
                {error && <Badge variant="destructive" className="shrink-0">{error}</Badge>}
                <Textarea
                  readOnly
                  placeholder="Bcrypt hash will appear here..."
                  className="flex-1 w-full resize-none font-mono text-xs"
                  value={hash}
                />
                {hash && (
                  <div className="shrink-0 text-xs text-muted-foreground">
                    {hash.length} characters • {hashRounds} rounds
                  </div>
                )}
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0 flex-wrap gap-2 space-y-0">
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4" />
                  Verify
                </CardTitle>
                <Button size="sm" onClick={handleVerify} disabled={working || !password || !verifyHash.trim()}>
                  {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  {working ? 'Verifying...' : 'Verify'}
                </Button>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-4 pt-0 flex flex-col gap-3">
                <Textarea
                  placeholder="Paste bcrypt hash to verify against..."
                  className="flex-1 w-full resize-none font-mono text-xs"
                  value={verifyHash}
                  onChange={(e) => { setVerifyHash(e.target.value); setVerifyResult(null); setError(null) }}
                />
                {error && <Badge variant="destructive" className="shrink-0">{error}</Badge>}
                {verifyResult !== null && (
                  <div className={cn('flex items-center gap-2 text-sm shrink-0', verifyResult ? 'text-green-600' : 'text-destructive')}>
                    {verifyResult ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {verifyResult ? 'Password matches hash ✓' : 'Password does not match hash ✗'}
                  </div>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
