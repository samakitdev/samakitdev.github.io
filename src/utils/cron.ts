const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

interface FieldSpec {
  name: string
  min: number
  max: number
  /** Three-letter names, the first standing for `min`. */
  names?: string[]
}

const shortNames = (names: string[]) => names.map((n) => n.slice(0, 3).toLowerCase())

const SPECS: FieldSpec[] = [
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day of month', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12, names: shortNames(MONTHS) },
  { name: 'day of week', min: 0, max: 7, names: shortNames(DAYS) },
]

interface Part {
  /** null for "*". */
  from: number | null
  to: number | null
  step: number | null
}

interface Field {
  parts: Part[]
  values: number[]
  /** False if the field starts with "*". */
  restricted: boolean
}

export interface Cron {
  minute: Field
  hour: Field
  day: Field
  month: Field
  weekday: Field
}

function parseValue(text: string, spec: FieldSpec): number {
  const named = spec.names?.indexOf(text.toLowerCase()) ?? -1
  const value = named >= 0 ? named + spec.min : /^\d+$/.test(text) ? Number(text) : NaN
  if (!(value >= spec.min && value <= spec.max)) {
    throw new Error(`"${text}" is not a valid ${spec.name} (${spec.min}-${spec.max})`)
  }
  return value
}

function parseField(text: string, spec: FieldSpec): Field {
  const values = new Set<number>()
  const parts = text.split(',').map((item): Part => {
    const [range, stepText, extra] = item.split('/')
    const step = stepText === undefined ? null : Number(stepText)
    if (extra !== undefined || (step !== null && !(/^\d+$/.test(stepText) && step > 0))) {
      throw new Error(`"${item}" has an invalid step in the ${spec.name} field`)
    }

    let from: number | null = null
    let to: number | null = null
    if (range !== '*') {
      const [first, last, more] = range.split('-')
      if (more !== undefined) throw new Error(`"${item}" is not a valid ${spec.name}`)
      from = parseValue(first, spec)
      // "5/10" means from 5 to the end of the field in steps of 10.
      to = last !== undefined ? parseValue(last, spec) : step !== null ? spec.max : from
      if (to < from) throw new Error(`"${range}" runs backwards in the ${spec.name} field`)
    }
    for (let v = from ?? spec.min; v <= (to ?? spec.max); v += step ?? 1) values.add(v)
    return { from, to, step }
  })
  return { parts, values: [...values].sort((a, b) => a - b), restricted: !text.startsWith('*') }
}

/** Parses a five-field cron expression or one of the @ shortcuts. Throws if it is invalid. */
export function parseCron(expression: string): Cron {
  const text = expression.trim()
  const fields = (MACROS[text.toLowerCase()] ?? text).split(/\s+/)
  if (fields.length !== 5) throw new Error('Use five fields: minute, hour, day of month, month, day of week')
  const [minute, hour, day, month, weekday] = fields.map((f, i) => parseField(f, SPECS[i]))
  // Both 0 and 7 mean Sunday.
  weekday.values = [...new Set(weekday.values.map((v) => v % 7))].sort((a, b) => a - b)
  return { minute, hour, day, month, weekday }
}

function join(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

function describeParts(field: Field, unit: string, name: (v: number) => string): string {
  return join(
    field.parts.map(({ from, to, step }) => {
      const span = from === null || to === null ? '' : from === to ? name(from) : `${name(from)} through ${name(to)}`
      if (step === null) return span || `every ${unit}`
      const every = step === 1 ? `every ${unit}` : `every ${step} ${unit}s`
      return span ? `${every} from ${span}` : every
    })
  )
}

const pad = (n: number) => String(n).padStart(2, '0')

/** True if every part is a single value, such as "9" or "9,17". */
const isList = (field: Field) => field.parts.every((p) => p.from !== null && p.from === p.to && p.step === null)

/** The step of a lone "* /n" field, otherwise null. */
const wholeStep = (field: Field) => (field.parts.length === 1 && field.parts[0].from === null ? field.parts[0].step : null)

const isEvery = (field: Field) => field.parts.length === 1 && field.parts[0].from === null && (field.parts[0].step ?? 1) === 1

function describeTime({ minute, hour }: Cron): string {
  if (isList(minute) && isList(hour) && minute.values.length * hour.values.length <= 6) {
    return `At ${join(hour.values.flatMap((h) => minute.values.map((m) => `${pad(h)}:${pad(m)}`)))}`
  }

  const minuteStep = wholeStep(minute)
  let text: string
  if (isEvery(minute)) text = 'Every minute'
  else if (minuteStep) text = `Every ${minuteStep} minutes${60 % minuteStep ? ', restarting each hour' : ''}`
  else text = `At minute ${describeParts(minute, 'minute', String)}`

  const hourStep = wholeStep(hour)
  if (isEvery(hour)) return isList(minute) ? `${text} of every hour` : text
  if (hourStep) return `${text}, every ${hourStep} hours${24 % hourStep ? ' (restarting each day)' : ''}`
  return `${text}, during ${describeParts(hour, 'hour', (h) => `${pad(h)}:00`)}`
}

/** The schedule in plain English. */
export function describeCron(cron: Cron): string {
  const { day, month, weekday } = cron
  const days: string[] = []
  if (!isEvery(day)) days.push(`on day ${describeParts(day, 'day', String)} of the month`)
  if (!isEvery(weekday)) days.push(`on ${describeParts(weekday, 'weekday', (v) => DAYS[v % 7])}`)
  // With both restricted either one is enough; if one starts with "*", both must match.
  const joiner = day.restricted && weekday.restricted ? ' or ' : ' and '

  let text = describeTime(cron)
  if (days.length) text += `, ${days.join(joiner)}`
  if (!isEvery(month)) text += `, in ${describeParts(month, 'month', (v) => MONTHS[v - 1])}`
  return text
}

/**
 * The next times the schedule fires after `from`, in local time or UTC. Times skipped by a
 * daylight saving change are left out. Returns fewer than `count` for impossible dates.
 */
export function nextRuns(cron: Cron, from: Date, count: number, utc = false): Date[] {
  const runs: Date[] = []
  const year = utc ? from.getUTCFullYear() : from.getFullYear()
  const month = utc ? from.getUTCMonth() : from.getMonth()
  const date = utc ? from.getUTCDate() : from.getDate()

  // Long enough to reach 29 February even across a skipped leap year.
  for (let offset = 0; offset < 366 * 9 && runs.length < count; offset++) {
    // Noon UTC is used only to walk the calendar.
    const calendar = new Date(Date.UTC(year, month, date + offset, 12))
    const y = calendar.getUTCFullYear()
    const m = calendar.getUTCMonth()
    const d = calendar.getUTCDate()
    if (!cron.month.values.includes(m + 1)) continue

    const dayMatches = cron.day.values.includes(d)
    const weekdayMatches = cron.weekday.values.includes(calendar.getUTCDay())
    const matches =
      cron.day.restricted && cron.weekday.restricted ? dayMatches || weekdayMatches : dayMatches && weekdayMatches
    if (!matches) continue

    for (const h of cron.hour.values) {
      for (const min of cron.minute.values) {
        const run = utc ? new Date(Date.UTC(y, m, d, h, min)) : new Date(y, m, d, h, min)
        if (!utc && run.getHours() !== h) continue
        if (run > from && runs.length < count) runs.push(run)
      }
    }
  }
  return runs
}
