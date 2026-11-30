import type { Goals } from '../data.ts'
import { microKeys, type MicroKey } from './micronutrients.ts'

// Body measurements stay on the journal for hydration and older backups.
// They never produce a calorie, macro, or micronutrient target.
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

export type TargetOverrides = Partial<Pick<Goals, 'calories' | 'protein' | 'carbs' | 'fat'>> & {
  micros?: Partial<Record<MicroKey, number>>
}
export const macroKeys = ['calories', 'protein', 'carbs', 'fat'] as const
export type MacroKey = typeof macroKeys[number]
export const massKeys = ['protein', 'carbs', 'fat'] as const
export type MassKey = typeof massKeys[number]
export const massBasis = ['g', 'perKg', 'perLb'] as const
export type MassBasis = typeof massBasis[number]
export const macroModes = ['exact', 'range'] as const
export type MacroMode = typeof macroModes[number]

/** Absolute grams or kcal the user typed. Basis only changes how the editor displays them. */
export type MacroSpan = {
  mode: MacroMode
  basis: MassBasis
  exact?: number
  low?: number
  high?: number
}

export type MacroPlan = {
  weightKg?: number
  calories?: MacroSpan
  protein?: MacroSpan
  carbs?: MacroSpan
  fat?: MacroSpan
}

const positive = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 100_000

export function validOverrides(value: unknown): value is TargetOverrides {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  if (!macroKeys.every(key => record[key] === undefined || positive(record[key]))) return false
  const micros = record.micros
  if (micros === undefined) return true
  return !!micros && typeof micros === 'object' && !Array.isArray(micros) &&
    Object.entries(micros).every(([key, item]) => (microKeys as string[]).includes(key) && positive(item))
}

function validSpan(value: unknown, calories = false): value is MacroSpan {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const span = value as Record<string, unknown>
  if (!(macroModes as readonly unknown[]).includes(span.mode)) return false
  if (!(massBasis as readonly unknown[]).includes(span.basis)) return false
  if (calories && span.basis !== 'g') return false
  if (span.mode === 'exact') return positive(span.exact) && span.low === undefined && span.high === undefined
  return positive(span.low) && positive(span.high) && (span.low as number) <= (span.high as number) && span.exact === undefined
}

export function validPlan(value: unknown): value is MacroPlan {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const plan = value as Record<string, unknown>
  const weight = plan.weightKg
  if (weight !== undefined && !(typeof weight === 'number' && Number.isFinite(weight) && weight > 0 && weight <= 500)) return false
  return macroKeys.every(key => plan[key] === undefined || validSpan(plan[key], key === 'calories'))
}

/** The single number a span contributes. A range uses the top the user typed. */
export function spanTarget(span?: MacroSpan): number | undefined {
  if (!span) return
  const value = span.mode === 'range' ? span.high : span.exact
  return value !== undefined && value > 0 ? value : undefined
}

export type EffectiveTargets = {
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  micros: Partial<Record<MicroKey, number>>
  source: Record<MacroKey, 'edited' | 'goal' | 'unset'>
}

/**
 * Targets come only from numbers the user typed.
 * A macro plan wins, then an older edited override, then a goal saved earlier.
 */
export function effectiveTargets(
  goals: Pick<Goals, 'calories' | 'protein' | 'carbs' | 'fat'>,
  overrides?: TargetOverrides,
  plan?: MacroPlan,
): EffectiveTargets {
  const result: EffectiveTargets = {
    micros: {},
    source: { calories: 'unset', protein: 'unset', carbs: 'unset', fat: 'unset' },
  }
  for (const key of macroKeys) {
    const planned = spanTarget(plan?.[key])
    if (planned !== undefined) {
      result[key] = planned
      result.source[key] = 'goal'
    } else if (overrides?.[key] !== undefined) {
      result[key] = overrides[key]
      result.source[key] = 'edited'
    } else if (goals[key] > 0) {
      result[key] = goals[key]
      result.source[key] = 'goal'
    }
  }
  for (const key of microKeys) {
    const value = overrides?.micros?.[key]
    if (value !== undefined) result.micros[key] = value
  }
  return result
}

export const activeGoals = (goals: Goals, targets: EffectiveTargets): Goals => ({
  ...goals,
  calories: targets.calories ?? 0,
  protein: targets.protein ?? 0,
  carbs: targets.carbs ?? 0,
  fat: targets.fat ?? 0,
})

export const kcalFactor = { protein: 4, carbs: 4, fat: 9 } as const

export function gramsFromShown(basis: MassBasis, weightKg: number | undefined, shown: number): number | undefined {
  if (!(shown > 0) || !Number.isFinite(shown)) return
  if (basis === 'g') return shown
  if (!weightKg || !(weightKg > 0)) return
  if (basis === 'perKg') return shown * weightKg
  return shown * weightKg * lbPerKg
}

export function shownFromGrams(basis: MassBasis, weightKg: number | undefined, grams: number): number | undefined {
  if (!(grams > 0) || !Number.isFinite(grams)) return
  if (basis === 'g') return grams
  if (!weightKg || !(weightKg > 0)) return
  if (basis === 'perKg') return grams / weightKg
  return grams / (weightKg * lbPerKg)
}

export function macroEnergy(grams: Partial<Record<MassKey, number>>) {
  const protein = grams.protein !== undefined ? grams.protein * kcalFactor.protein : undefined
  const carbs = grams.carbs !== undefined ? grams.carbs * kcalFactor.carbs : undefined
  const fat = grams.fat !== undefined ? grams.fat * kcalFactor.fat : undefined
  const parts = [protein, carbs, fat].filter((item): item is number => item !== undefined)
  return { protein, carbs, fat, total: parts.length ? parts.reduce((sum, item) => sum + item, 0) : undefined }
}

export function impactPercent(amount: number | undefined, goal: number | undefined) {
  if (amount === undefined || goal === undefined || !(goal > 0)) return
  return Math.round(amount / goal * 100)
}

/** Servings of a food that meet a goal the user already typed. */
export function servingsForGoal(perServing: number | undefined, goal: number | undefined) {
  if (perServing === undefined || goal === undefined || !(perServing > 0) || !(goal > 0)) return
  const servings = goal / perServing
  if (!Number.isFinite(servings) || servings <= 0 || servings > 1000) return
  return servings
}
