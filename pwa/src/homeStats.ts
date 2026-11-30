import { daysOfWeek, type DayLog } from './data.ts'

export function weekMinutes(days: Record<string, DayLog>, day: string, read: (log: DayLog) => number | undefined) {
  const values = daysOfWeek(day).map(key => read(days[key] ?? {})).filter((value): value is number => value !== undefined)
  return { total: values.reduce((sum, value) => sum + value, 0), logged: values.length }
}

export function sleepAverage(days: Record<string, DayLog>, day: string) {
  const values = daysOfWeek(day).map(key => days[key]?.sleep).filter((value): value is number => value !== undefined)
  if (!values.length) return
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export function weightOnOrBefore(history: Record<string, number> | undefined, day: string) {
  const dates = Object.keys(history ?? {}).filter(key => key <= day).sort()
  const last = dates.at(-1)
  return last === undefined ? undefined : history?.[last]
}
