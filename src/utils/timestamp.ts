export function parseToDate(input: string): Date | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  let date: Date
  if (/^\d{4}$/.test(trimmed)) {
    // A bare four-digit number is a year, not an offset from 1970.
    date = new Date(`${trimmed}-01-01T00:00:00Z`)
  } else if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed)
    // Below 1e11 is seconds (up to the year 5138); anything larger is milliseconds.
    date = new Date(Math.abs(num) < 1e11 ? num * 1000 : num)
  } else {
    date = new Date(trimmed)
  }
  return Number.isNaN(date.getTime()) ? null : date
}
