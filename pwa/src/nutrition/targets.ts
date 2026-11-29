import type { Goals } from '../data.ts'
import { microKeys, microDef, type MicroKey } from './micronutrients.ts'

// Estimated targets. These are calculated from the user's own measurements and are always
// editable. They are general estimates and not medical advice.
export const sexes = ['female', 'male'] as const
export const activityLevels = ['sedentary', 'light', 'moderate', 'very', 'extra'] as const
export const goalChoices = ['lose', 'maintain', 'gain'] as const
export type Sex = typeof sexes[number]
export type Activity = typeof activityLevels[number]
export type GoalChoice = typeof goalChoices[number]
export type UnitSystem = 'imperial' | 'metric'

export type BodyProfile = {
  units: UnitSystem
  heightCm: number
  weightKg: number
  age: number
  sex: Sex
  activity: Activity
  goal?: GoalChoice
}

export const activityFactor: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, extra: 1.9 }
export const activityLabels: Record<Activity, string> = {
  sedentary: 'Sedentary (little exercise)',
  light: 'Light (1–3 days a week)',
  moderate: 'Moderate (3–5 days a week)',
  very: 'Very active (6–7 days a week)',
  extra: 'Extra active (hard training)',
}
export const goalLabels: Record<GoalChoice, string> = { lose: 'Lose weight', maintain: 'Maintain weight', gain: 'Gain weight' }
export const sexLabels: Record<Sex, string> = { female: 'Female', male: 'Male' }
const goalAdjust: Record<GoalChoice, number> = { lose: -500, maintain: 0, gain: 300 }
const proteinPerKg: Record<GoalChoice, number> = { lose: 1.8, maintain: 1.6, gain: 1.8 }
const floorCalories: Record<Sex, number> = { female: 1200, male: 1500 }
const fatShare = 0.25

export const limits = { heightCm: [100, 250], weightKg: [30, 300], age: [15, 100] } as const
export const lbPerKg = 2.2046226218
export const cmPerInch = 2.54
export const toKg = (lb: number) => lb / lbPerKg
export const toLb = (kg: number) => kg * lbPerKg
export const toCm = (inches: number) => inches * cmPerInch
export const toInches = (cm: number) => cm / cmPerInch

export function validBody(value: unknown): value is BodyProfile {
  if (!value || typeof value !== 'object') return false
  const body = value as Record<string, unknown>
  const inRange = (key: keyof typeof limits) => typeof body[key] === 'number' &&
    Number.isFinite(body[key]) && (body[key] as number) >= limits[key][0] && (body[key] as number) <= limits[key][1]
  return (body.units === 'imperial' || body.units === 'metric') &&
    inRange('heightCm') && inRange('weightKg') && inRange('age') &&
    (sexes as readonly unknown[]).includes(body.sex) &&
    (activityLevels as readonly unknown[]).includes(body.activity) &&
    (body.goal === undefined || (goalChoices as readonly unknown[]).includes(body.goal))
}

export function bmr(body: BodyProfile) {
  // Mifflin-St Jeor
  return 10 * body.weightKg + 6.25 * body.heightCm - 5 * body.age + (body.sex === 'male' ? 5 : -161)
}

export type CalculatedTargets = {
  bmr: number; maintenance: number; calories: number; protein: number; carbs: number; fat: number
}
const roundTo = (value: number, step: number) => Math.round(value / step) * step

export function calculateTargets(body: BodyProfile | undefined): CalculatedTargets | undefined {
  if (!body || !validBody(body)) return
  const base = bmr(body)
  const maintenance = base * activityFactor[body.activity]
  const goal = body.goal ?? 'maintain'
  const calories = Math.max(floorCalories[body.sex], roundTo(maintenance + goalAdjust[goal], 10))
  const protein = Math.round(body.weightKg * proteinPerKg[goal])
  const fat = Math.round(calories * fatShare / 9)
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4))
  return { bmr: Math.round(base), maintenance: roundTo(maintenance, 10), calories, protein, carbs, fat }
}

export type TargetOverrides = Partial<Pick<Goals, 'calories' | 'protein' | 'carbs' | 'fat'>> & {
  micros?: Partial<Record<MicroKey, number>>
}
export const macroKeys = ['calories', 'protein', 'carbs', 'fat'] as const

export function validOverrides(value: unknown): value is TargetOverrides {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  const amount = (item: unknown) => typeof item === 'number' && Number.isFinite(item) && item > 0 && item <= 100_000
  if (!macroKeys.every(key => record[key] === undefined || amount(record[key]))) return false
  const micros = record.micros
  if (micros === undefined) return true
  return !!micros && typeof micros === 'object' && !Array.isArray(micros) &&
    Object.entries(micros).every(([key, item]) => (microKeys as string[]).includes(key) && amount(item))
}

export type EffectiveTargets = {
  calories?: number; protein?: number; carbs?: number; fat?: number
  micros: Partial<Record<MicroKey, number>>
  calculated?: CalculatedTargets
  source: Record<typeof macroKeys[number], 'edited' | 'goal' | 'calculated' | 'unset'>
}

/** An edited value wins, then a goal the user typed in earlier, then the calculated estimate. */
export function effectiveTargets(
  goals: Pick<Goals, 'calories' | 'protein' | 'carbs' | 'fat'>, body?: BodyProfile, overrides?: TargetOverrides,
): EffectiveTargets {
  const calculated = calculateTargets(body)
  const result: EffectiveTargets = { micros: {}, calculated, source: { calories: 'unset', protein: 'unset', carbs: 'unset', fat: 'unset' } }
  for (const key of macroKeys) {
    const edited = overrides?.[key]
    if (edited !== undefined) { result[key] = edited; result.source[key] = 'edited' }
    else if (goals[key] > 0) { result[key] = goals[key]; result.source[key] = 'goal' }
    else if (calculated) { result[key] = calculated[key]; result.source[key] = 'calculated' }
  }
  for (const key of microKeys) {
    const value = overrides?.micros?.[key] ?? (calculated ? microDef(key).reference : undefined)
    if (value !== undefined) result.micros[key] = value
  }
  return result
}

export const activeGoals = (goals: Goals, targets: EffectiveTargets): Goals => ({
  ...goals,
  calories: targets.calories ?? 0, protein: targets.protein ?? 0, carbs: targets.carbs ?? 0, fat: targets.fat ?? 0,
})
