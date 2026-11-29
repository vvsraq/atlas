import type { DayLog } from '../data.ts'
import { validBody, type BodyProfile } from './targets.ts'

export const mlPerFlOz = 29.5735295625
export const mlPerGallon = 128 * mlPerFlOz
export type WaterUnit = 'ml' | 'oz'
export type WaterEntry = { id: string; ml: number }
export type HydrationSettings = { unit: WaterUnit; targetMl?: number }

export const toWaterMl = (amount: number, unit: WaterUnit) => amount * (unit === 'oz' ? mlPerFlOz : 1)
export const fromWaterMl = (ml: number, unit: WaterUnit) => ml / (unit === 'oz' ? mlPerFlOz : 1)

export function hydrationTotal(log: DayLog) {
  return (log.water ?? 0) * mlPerGallon + (log.waterEntries ?? []).reduce((sum, entry) => sum + entry.ml, 0)
}

export function hydrationSummary(log: DayLog, legacyGoal: number, body?: BodyProfile, settings?: HydrationSettings) {
  const unit = settings?.unit ?? (body?.units === 'metric' ? 'ml' : 'oz')
  const legacyMl = legacyGoal > 0 ? legacyGoal * mlPerGallon : undefined
  // This rough adult estimate is optional. Younger users can enter a target if they have one.
  const estimateMl = validBody(body) && body.age >= 18 ? Math.round(body.weightKg * 30 / 50) * 50 : undefined
  const targetMl = settings?.targetMl ?? legacyMl ?? estimateMl
  return {
    unit, totalMl: hydrationTotal(log), targetMl,
    estimated: settings?.targetMl === undefined && legacyMl === undefined && estimateMl !== undefined,
    hasEntries: log.water !== undefined || Boolean(log.waterEntries?.length),
  }
}

export type HydrationSummary = ReturnType<typeof hydrationSummary>

export function waterLabel(ml: number, unit: WaterUnit) {
  const value = fromWaterMl(ml, unit).toLocaleString('en-US', { maximumFractionDigits: 1 })
  return value + (unit === 'oz' ? ' fl oz' : ' mL')
}
