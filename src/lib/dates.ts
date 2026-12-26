const DUE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
const MINUTE = 60_000
const HOUR = 60 * MINUTE

const pad = (value: number) => String(value).padStart(2, '0')

/** Checks for a real calendar date, so 2026-02-30 is rejected rather than rolled over. */
export function isValidDue(value: string): boolean {
  const match = DUE_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day, hour, minute] = match.slice(1).map(Number) as [number, number, number, number, number]
  // Date reads years 0 to 99 as 1900 to 1999.
  if (year < 100 || month < 1 || month > 12 || hour > 23 || minute > 59) return false
  return day >= 1 && day <= new Date(year, month, 0).getDate()
}

/** Reads a due value in the device's own time zone. */
export function parseDue(due: string): Date {
  const [year, month, day, hour, minute] = (DUE_PATTERN.exec(due) ?? []).slice(1).map(Number)
  return new Date(year ?? NaN, (month ?? NaN) - 1, day, hour, minute)
}

/** The local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function toDue(date: Date): string {
  return `${dayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function dueDay(due: string): string {
  return due.slice(0, 10)
}

export function dueTime(due: string): string {
  return due.slice(11)
}

/** Midnight on the day `days` after `date`. Built from calendar fields, so clock changes cannot shift it. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function parseDay(key: string): Date {
  return parseDue(`${key}T00:00`)
}

function dayDifference(from: Date, to: Date): number {
  return Math.round((addDays(to, 0).getTime() - addDays(from, 0).getTime()) / (24 * HOUR))
}

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`

/** "in 5 hours", "tomorrow", "in 3 days", or "2 days late" once the due time has passed. */
export function describeDue(due: string, now: Date): string {
  const date = parseDue(due)
  const ahead = date.getTime() - now.getTime()
  if (ahead < 0) {
    const late = -ahead
    if (late < HOUR) return `${plural(Math.max(1, Math.floor(late / MINUTE)), 'minute')} late`
    if (late < 24 * HOUR) return `${plural(Math.floor(late / HOUR), 'hour')} late`
    return `${plural(Math.floor(late / (24 * HOUR)), 'day')} late`
  }
  if (ahead < MINUTE) return 'due now'
  if (ahead < HOUR) return `in ${plural(Math.floor(ahead / MINUTE), 'minute')}`
  const days = dayDifference(now, date)
  if (days === 0 || ahead < 12 * HOUR) return `in ${plural(Math.floor(ahead / HOUR), 'hour')}`
  return days === 1 ? 'tomorrow' : `in ${days} days`
}

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('en-AU', options)
  return (date: Date) => format.format(date)
}

export const formatWeekday = formatter({ weekday: 'short' })
export const formatMonth = formatter({ month: 'short' })
export const formatMonthYear = formatter({ month: 'long', year: 'numeric' })
export const formatFullDate = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** Whole weeks, Monday first, covering the month that contains `date`. */
export function monthWeeks(date: Date): Date[][] {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  const start = addDays(first, -((first.getDay() + 6) % 7))
  const weeks: Date[][] = []
  for (let week = 0; week < 6; week++) {
    const days = Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day))
    if (week > 0 && days[0]?.getMonth() !== first.getMonth()) break
    weeks.push(days)
  }
  return weeks
}
