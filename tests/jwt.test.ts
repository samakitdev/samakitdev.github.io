import { describe, expect, it } from 'vitest'
import { bytesToBase64, encodeText } from '@/utils/base64'
import { decodeJwt, timeClaims, timeStatus, verifyJwt } from '@/utils/jwt'

const toUrl = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const part = (value: unknown) => toUrl(encodeText(JSON.stringify(value)))

async function makeToken(alg: string, key: CryptoKey, params: AlgorithmIdentifier | RsaPssParams | EcdsaParams) {
  const input = `${part({ alg, typ: 'JWT' })}.${part({ sub: '1', name: 'Zoë' })}`
  const signature = await crypto.subtle.sign(params, key, new TextEncoder().encode(input))
  return `${input}.${toUrl(bytesToBase64(signature))}`
}

const hmacKey = (secret: string) =>
  crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])

async function pem(key: CryptoKey) {
  const body = bytesToBase64(await crypto.subtle.exportKey('spki', key))
  return `-----BEGIN PUBLIC KEY-----\n${body.match(/.{1,64}/g)!.join('\n')}\n-----END PUBLIC KEY-----`
}

describe('decodeJwt', () => {
  const token = `${part({ alg: 'HS256' })}.${part({ name: 'Zoë' })}.abc`

  it('reads header and payload, including non-ASCII text', () => {
    expect(decodeJwt(token)).toMatchObject({ header: { alg: 'HS256' }, payload: { name: 'Zoë' }, signature: 'abc' })
  })

  it('ignores a Bearer prefix and line breaks', () => {
    expect(decodeJwt(`Bearer ${token.slice(0, 10)}\n${token.slice(10)}\n`).payload).toEqual({ name: 'Zoë' })
  })

  it.each([
    ['abc', 'three parts'],
    ['a.b.c.d.e', 'encrypted'],
    [`!!.${part({})}.x`, 'header'],
    [`${part({})}.${part([1])}.x`, 'payload'],
  ])('rejects %s', (input, message) => {
    expect(() => decodeJwt(input)).toThrow(message)
  })
})

describe('time claims', () => {
  it('converts seconds to dates and skips other types', () => {
    expect(timeClaims({ iat: 0, exp: 'soon' })).toEqual([{ claim: 'iat', label: 'Issued at', date: new Date(0) }])
  })

  it('reports whether the token is usable now', () => {
    expect(timeStatus({ exp: 10 }, 10_000)).toBe('expired')
    expect(timeStatus({ nbf: 20 }, 10_000)).toBe('not-yet-valid')
    expect(timeStatus({ exp: 20 }, 10_000)).toBe('current')
    expect(timeStatus({ iat: 1 }, 10_000)).toBeNull()
  })
})

describe('verifyJwt', () => {
  it('checks an HMAC signature with a text or Base64 secret', async () => {
    const jwt = decodeJwt(await makeToken('HS256', await hmacKey('secret'), 'HMAC'))
    expect(await verifyJwt(jwt, 'secret\n')).toBe(true)
    expect(await verifyJwt(jwt, encodeText('secret'), 'base64')).toBe(true)
    expect(await verifyJwt(jwt, 'wrong')).toBe(false)
  })

  it.each([
    ['RS256', { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, { name: 'RSASSA-PKCS1-v1_5' }],
    ['PS256', { name: 'RSA-PSS', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, { name: 'RSA-PSS', saltLength: 32 }],
    ['ES256', { name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }],
  ])('checks %s with a PEM, JWK or JWKS public key', async (alg, generate, params) => {
    const pair = (await crypto.subtle.generateKey(generate, true, ['sign', 'verify'])) as CryptoKeyPair
    const jwt = decodeJwt(await makeToken(alg, pair.privateKey, params))
    const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey)

    expect(await verifyJwt(jwt, await pem(pair.publicKey))).toBe(true)
    expect(await verifyJwt(jwt, JSON.stringify(jwk))).toBe(true)
    expect(await verifyJwt(jwt, JSON.stringify({ keys: [jwk] }))).toBe(true)
    expect(await verifyJwt({ ...jwt, signingInput: `${jwt.signingInput}x` }, JSON.stringify(jwk))).toBe(false)
  })

  it('refuses unsigned tokens and public keys used as HMAC secrets', async () => {
    const unsigned = decodeJwt(`${part({ alg: 'none' })}.${part({})}.`)
    await expect(verifyJwt(unsigned, 'secret')).rejects.toThrow('unsigned')
    const jwt = decodeJwt(`${part({ alg: 'HS256' })}.${part({})}.abc`)
    await expect(verifyJwt(jwt, '-----BEGIN PUBLIC KEY-----')).rejects.toThrow('shared secret')
  })

  it('explains a key that does not fit the algorithm', async () => {
    const jwt = decodeJwt(`${part({ alg: 'RS256' })}.${part({})}.abc`)
    await expect(verifyJwt(jwt, '{"kty":"EC"}')).rejects.toThrow('cannot be used')
  })
})
