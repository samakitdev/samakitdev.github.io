/** Splits a command the way a POSIX shell would, without expanding variables. */
export function tokenize(command: string): string[] {
  const words: string[] = []
  let word: string | null = null
  let i = 0
  const ANSI: Record<string, string> = { n: '\n', r: '\r', t: '\t', '\\': '\\', "'": "'", '"': '"' }
  const unclosed = () => new Error('A quote is not closed.')

  while (i < command.length) {
    const char = command[i]
    if (/\s/.test(char)) {
      if (word !== null) words.push(word)
      word = null
      i++
    } else if (char === '\\') {
      // A backslash at the end of a line joins it to the next.
      const next = command.slice(i + 1, i + 3)
      if (next.startsWith('\n')) i += 2
      else if (next === '\r\n') i += 3
      else {
        word = (word ?? '') + (command[i + 1] ?? '')
        i += 2
      }
    } else if (char === "'") {
      const end = command.indexOf("'", i + 1)
      if (end < 0) throw unclosed()
      word = (word ?? '') + command.slice(i + 1, end)
      i = end + 1
    } else if (char === '$' && command[i + 1] === "'") {
      // $'...' is what browsers' "Copy as cURL" uses for newlines and quotes.
      word ??= ''
      for (i += 2; command[i] !== "'"; i++) {
        if (i >= command.length) throw unclosed()
        if (command[i] !== '\\') word += command[i]
        else {
          const escape = command[++i]
          const code = /^(?:x([0-9a-fA-F]{2})|u([0-9a-fA-F]{4}))/.exec(command.slice(i))
          if (code) {
            word += String.fromCharCode(parseInt(code[1] ?? code[2], 16))
            i += code[0].length - 1
          } else word += ANSI[escape] ?? `\\${escape}`
        }
      }
      i++
    } else if (char === '"') {
      word ??= ''
      for (i++; command[i] !== '"'; i++) {
        if (i >= command.length) throw unclosed()
        if (command[i] === '\\' && '"\\$`\n'.includes(command[i + 1])) {
          if (command[++i] !== '\n') word += command[i]
        } else word += command[i]
      }
      i++
    } else {
      word = (word ?? '') + char
      i++
    }
  }
  if (word !== null) words.push(word)
  return words
}

export interface Request {
  url: string
  method: string
  headers: [string, string][]
  body?: string
  form: { name: string; value: string; file: boolean }[]
  user?: { name: string; password: string }
  insecure: boolean
  followRedirects: boolean
  warnings: string[]
}

const SHORT: Record<string, string> = {
  X: 'request', H: 'header', d: 'data', F: 'form', u: 'user', A: 'user-agent', e: 'referer', b: 'cookie',
  G: 'get', I: 'head', L: 'location', k: 'insecure', s: 'silent', S: 'show-error', v: 'verbose', i: 'include',
  f: 'fail', g: 'globoff', o: 'output', m: 'max-time', w: 'write-out', x: 'proxy', E: 'cert', D: 'dump-header',
  c: 'cookie-jar', T: 'upload-file', O: 'remote-name',
}
const WITH_VALUE = new Set([
  'request', 'header', 'data', 'data-raw', 'data-binary', 'data-ascii', 'data-urlencode', 'json', 'form', 'user',
  'user-agent', 'referer', 'cookie', 'url', 'output', 'max-time', 'connect-timeout', 'retry', 'retry-delay',
  'write-out', 'proxy', 'cert', 'key', 'cacert', 'dump-header', 'cookie-jar', 'upload-file',
])
/** Options that only change what curl prints, so they can be dropped without a note. */
const QUIET = new Set(['silent', 'show-error', 'verbose', 'include', 'fail', 'globoff', 'compressed'])

export function parseCurl(command: string): Request {
  const words = tokenize(command.trim().replace(/^\$\s+/, ''))
  if (words.shift() !== 'curl') throw new Error('The command should start with "curl".')

  const request: Request = {
    url: '', method: '', headers: [], form: [], insecure: false, followRedirects: false, warnings: [],
  }
  const data: string[] = []
  let get = false
  let head = false
  let json = false

  const apply = (option: string, value: string) => {
    switch (option) {
      case 'request': request.method = value; break
      case 'header': {
        const colon = value.indexOf(':')
        if (colon > 0) request.headers.push([value.slice(0, colon).trim(), value.slice(colon + 1).trim()])
        else if (value.endsWith(';')) request.headers.push([value.slice(0, -1), ''])
        break
      }
      case 'data': case 'data-ascii': case 'data-binary': case 'json':
        if (value.startsWith('@')) request.warnings.push(`The body is read from the file ${value.slice(1)}, which is not included.`)
        data.push(value)
        json ||= option === 'json'
        break
      case 'data-raw': data.push(value); break
      case 'data-urlencode': {
        const m = /^([^=@]*)([=@])([\s\S]*)$/.exec(value)
        if (m?.[2] === '@') request.warnings.push(`The value read from ${m[3]} is not included.`)
        if (!m) data.push(encodeURIComponent(value))
        else data.push(`${m[1] ? `${m[1]}=` : ''}${encodeURIComponent(m[3])}`)
        break
      }
      case 'form': {
        const equals = value.indexOf('=')
        const content = value.slice(equals + 1)
        const file = content.startsWith('@')
        request.form.push({ name: value.slice(0, equals), value: file ? content.slice(1).split(';')[0] : content, file })
        break
      }
      case 'user': {
        const [name, ...password] = value.split(':')
        request.user = { name, password: password.join(':') }
        break
      }
      case 'user-agent': request.headers.push(['User-Agent', value]); break
      case 'referer': request.headers.push(['Referer', value]); break
      case 'cookie':
        if (value.includes('=')) request.headers.push(['Cookie', value])
        else request.warnings.push(`The cookie file ${value} is not included.`)
        break
      case 'url': request.url = value; break
      case 'get': get = true; break
      case 'head': head = true; break
      case 'location': request.followRedirects = true; break
      case 'insecure': request.insecure = true; break
      default:
        if (!QUIET.has(option)) request.warnings.push(`The option --${option} was left out.`)
    }
  }

  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const next = (option: string) => {
      if (++i >= words.length) throw new Error(`--${option} needs a value.`)
      return words[i]
    }
    if (word.startsWith('--') && word.length > 2) {
      const option = word.slice(2)
      apply(option, WITH_VALUE.has(option) ? next(option) : '')
    } else if (word.startsWith('-') && word.length > 1) {
      // Short options can be joined (-sSL), and the last can carry its value (-XPOST).
      for (let j = 1; j < word.length; j++) {
        const option = SHORT[word[j]] ?? word[j]
        if (WITH_VALUE.has(option)) {
          apply(option, word.slice(j + 1) || next(option))
          break
        }
        apply(option, '')
      }
    } else if (!request.url) request.url = word
    else request.warnings.push(`Only the first address is converted; "${word}" was left out.`)
  }

  if (!request.url) throw new Error('The command has no address.')
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(request.url)) request.url = `http://${request.url}`

  const has = (name: string) => request.headers.some(([n]) => n.toLowerCase() === name.toLowerCase())
  if (data.length) {
    const joined = data.join(json ? '' : '&')
    if (get) request.url += `${request.url.includes('?') ? '&' : '?'}${joined}`
    else {
      request.body = joined
      if (!has('Content-Type')) {
        request.headers.push(['Content-Type', json ? 'application/json' : 'application/x-www-form-urlencoded'])
      }
      if (json && !has('Accept')) request.headers.push(['Accept', 'application/json'])
    }
  }
  request.method ||= head ? 'HEAD' : request.body !== undefined || request.form.length ? 'POST' : 'GET'
  return request
}

const quote = (text: string) => JSON.stringify(text)

export function toFetch(r: Request): string {
  const before: string[] = []
  const options: string[] = []
  if (r.method !== 'GET') options.push(`  method: ${quote(r.method)},`)

  const headers = r.headers.map(([n, v]) => `    ${quote(n)}: ${quote(v)},`)
  if (r.user) headers.push(`    "Authorization": "Basic " + btoa(${quote(`${r.user.name}:${r.user.password}`)}),`)
  if (headers.length) options.push(`  headers: {\n${headers.join('\n')}\n  },`)

  if (r.form.length) {
    before.push('const form = new FormData()')
    for (const field of r.form) {
      before.push(
        field.file
          ? `form.append(${quote(field.name)}, fileInput.files[0]) // ${field.value.replace(/\s+/g, ' ')}`
          : `form.append(${quote(field.name)}, ${quote(field.value)})`,
      )
    }
    before.push('')
    options.push('  body: form,')
  } else if (r.body !== undefined) options.push(`  body: ${quote(r.body)},`)

  const call = options.length ? `fetch(${quote(r.url)}, {\n${options.join('\n')}\n})` : `fetch(${quote(r.url)})`
  return [...before, `const response = await ${call}`, ''].join('\n')
}

export function toPython(r: Request): string {
  const args = [quote(r.url)]
  if (r.headers.length) {
    args.push(`headers={\n${r.headers.map(([n, v]) => `        ${quote(n)}: ${quote(v)},`).join('\n')}\n    }`)
  }
  if (r.form.length) {
    const fields = r.form.map((f) =>
      f.file
        ? `        (${quote(f.name)}, open(${quote(f.value)}, "rb")),`
        : `        (${quote(f.name)}, (None, ${quote(f.value)})),`,
    )
    args.push(`files=[\n${fields.join('\n')}\n    ]`)
  } else if (r.body !== undefined) {
    // requests would encode a plain string as Latin-1, so encode other text here.
    // eslint-disable-next-line no-control-regex
    args.push(`data=${quote(r.body)}${/^[\x00-\x7f]*$/.test(r.body) ? '' : '.encode()'}`)
  }
  if (r.user) args.push(`auth=(${quote(r.user.name)}, ${quote(r.user.password)})`)
  if (r.insecure) args.push('verify=False')
  if (r.method === 'HEAD' && r.followRedirects) args.push('allow_redirects=True')

  const standard = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].includes(r.method)
  const name = standard ? r.method.toLowerCase() : 'request'
  if (!standard) args.unshift(quote(r.method))
  const body = args.length === 1 ? args[0] : `\n    ${args.join(',\n    ')},\n`
  return `import requests\n\nresponse = requests.${name}(${body})\n`
}

/** Things the generated code cannot do that the command did. */
export function languageWarnings(r: Request, language: 'fetch' | 'python'): string[] {
  const warnings = [...r.warnings]
  if (language === 'fetch') {
    if (r.insecure) warnings.push('fetch cannot skip certificate checks (-k).')
    if (r.headers.some(([n]) => n.toLowerCase() === 'cookie')) warnings.push('Browsers do not let fetch set a Cookie header.')
    if (r.method === 'GET' && r.body !== undefined) warnings.push('fetch does not allow a body on a GET request.')
  }
  return warnings
}
