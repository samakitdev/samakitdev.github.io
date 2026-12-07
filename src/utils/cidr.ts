export interface Row {
  label: string
  value: string
}

function parseIPv4(text: string): bigint {
  const parts = text.split('.')
  if (parts.length !== 4 || !parts.every((p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255)) {
    throw new Error(`"${text}" is not a valid IPv4 address.`)
  }
  return parts.reduce((n, p) => (n << 8n) | BigInt(p), 0n)
}

const formatIPv4 = (n: bigint) => [24n, 16n, 8n, 0n].map((s) => (n >> s) & 255n).join('.')

function parseIPv6(text: string): bigint {
  const fail = () => new Error(`"${text}" is not a valid IPv6 address.`)
  let body = text
  // A trailing IPv4 address stands for the last two groups.
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(body)?.[1]
  if (v4) {
    const n = parseIPv4(v4)
    body = body.slice(0, -v4.length) + `${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}`
  }
  const halves = body.split('::')
  if (halves.length > 2) throw fail()
  const [head, tail] = halves.map((h) => (h ? h.split(':') : []))
  const missing = 8 - head.length - (tail?.length ?? 0)
  if (halves.length === 2 ? missing < 1 : missing !== 0) throw fail()
  const groups = tail ? [...head, ...Array<string>(missing).fill('0'), ...tail] : head
  return groups.reduce((n, g) => {
    if (!/^[0-9a-f]{1,4}$/i.test(g)) throw fail()
    return (n << 16n) | BigInt(`0x${g}`)
  }, 0n)
}

/** Shortest form (RFC 5952): lower case, with the longest run of zero groups as "::". */
export function formatIPv6(n: bigint): string {
  const groups = Array.from({ length: 8 }, (_, i) => ((n >> BigInt(112 - i * 16)) & 0xffffn).toString(16))
  let start = -1
  let length = 1
  for (let i = 0; i < 8; i++) {
    let j = i
    while (j < 8 && groups[j] === '0') j++
    if (j - i > length) [start, length] = [i, j - i]
  }
  if (start < 0) return groups.join(':')
  return `${groups.slice(0, start).join(':')}::${groups.slice(start + length).join(':')}`
}

const V4_RANGES: [string, number, string][] = [
  ['10.0.0.0', 8, 'Private'], ['172.16.0.0', 12, 'Private'], ['192.168.0.0', 16, 'Private'],
  ['127.0.0.0', 8, 'Loopback'], ['169.254.0.0', 16, 'Link-local'], ['100.64.0.0', 10, 'Carrier-grade NAT'],
  ['192.0.2.0', 24, 'Documentation'], ['198.51.100.0', 24, 'Documentation'], ['203.0.113.0', 24, 'Documentation'],
  ['224.0.0.0', 4, 'Multicast'], ['240.0.0.0', 4, 'Reserved'], ['0.0.0.0', 8, 'This network'],
]
const V6_RANGES: [string, number, string][] = [
  ['::1', 128, 'Loopback'], ['::', 128, 'Unspecified'], ['fc00::', 7, 'Unique local (private)'],
  ['fe80::', 10, 'Link-local'], ['ff00::', 8, 'Multicast'], ['2001:db8::', 32, 'Documentation'],
  ['2000::', 3, 'Global unicast'],
]

function kind(address: bigint, bits: number, ranges: typeof V4_RANGES, parse: (t: string) => bigint, other: string) {
  return ranges.find(([base, prefix]) => (address ^ parse(base)) >> BigInt(bits - prefix) === 0n)?.[2] ?? other
}

/** Takes "10.0.0.5/24", "10.0.0.5 255.255.255.0" or "2001:db8::1/64". No prefix means one address. */
export function describeCidr(input: string): Row[] {
  const [address, suffix, extra] = input.trim().split(/\s*\/\s*|\s+/)
  if (!address || extra !== undefined) throw new Error('Enter an address such as 192.168.1.10/24.')
  const v6 = address.includes(':')
  const bits = v6 ? 128 : 32
  const parse = v6 ? parseIPv6 : parseIPv4
  const format = v6 ? formatIPv6 : formatIPv4
  const ip = parse(address)

  let prefix = bits
  if (suffix !== undefined) {
    if (!v6 && suffix.includes('.')) {
      const inverse = parseIPv4(suffix) ^ 0xffffffffn
      if (inverse & (inverse + 1n)) throw new Error(`"${suffix}" is not a subnet mask.`)
      prefix = 32 - (inverse === 0n ? 0 : inverse.toString(2).length)
    } else {
      if (!/^\d{1,3}$/.test(suffix) || Number(suffix) > bits) throw new Error(`The prefix must be 0 to ${bits}.`)
      prefix = Number(suffix)
    }
  }

  const all = (1n << BigInt(bits)) - 1n
  const hostMask = (1n << BigInt(bits - prefix)) - 1n
  const mask = all ^ hostMask
  const network = ip & mask
  const last = network | hostMask
  const total = hostMask + 1n
  const count = (n: bigint) => n.toLocaleString('en-US')

  if (v6) {
    return [
      { label: 'Network', value: `${format(network)}/${prefix}` },
      { label: 'First address', value: format(network) },
      { label: 'Last address', value: format(last) },
      { label: 'Addresses', value: count(total) },
      { label: 'Type', value: kind(ip, 128, V6_RANGES, parseIPv6, 'Other') },
    ]
  }
  // A /31 is a point-to-point link and a /32 a single host: neither reserves addresses.
  const small = prefix >= 31
  return [
    { label: 'Network', value: `${format(network)}/${prefix}` },
    { label: 'Subnet mask', value: format(mask) },
    { label: 'Wildcard mask', value: format(hostMask) },
    { label: 'Broadcast', value: small ? 'None' : format(last) },
    { label: 'First host', value: format(small ? network : network + 1n) },
    { label: 'Last host', value: format(small ? last : last - 1n) },
    { label: 'Usable hosts', value: count(small ? total : total - 2n) },
    { label: 'Addresses', value: count(total) },
    { label: 'Type', value: kind(ip, 32, V4_RANGES, parseIPv4, 'Public') },
  ]
}
