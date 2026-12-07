/** Parses the query string of a URL, a bare "a=1&b=2" string, or a "#a=1" fragment. */
export function parseQuery(input: string): [key: string, values: string[]][] {
  let qs = input.trim()
  const mark = qs.indexOf('?')
  if (mark !== -1) qs = qs.slice(mark + 1).split('#')[0]
  else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(qs)) qs = qs.includes('#') ? qs.slice(qs.indexOf('#') + 1) : ''
  qs = qs.replace(/^[#&]/, '')
  if (!qs.includes('=') && mark === -1) return []

  const decode = (s: string) => {
    try {
      return decodeURIComponent(s.replace(/\+/g, ' '))
    } catch {
      return s
    }
  }
  const params = new Map<string, string[]>()
  for (const part of qs.split('&').filter(Boolean)) {
    const eq = part.indexOf('=')
    const key = decode(eq === -1 ? part : part.slice(0, eq))
    const value = eq === -1 ? '' : decode(part.slice(eq + 1))
    params.set(key, [...(params.get(key) ?? []), value])
  }
  return [...params]
}
