import type { Meal, Totals } from '../data.ts'
import { mealTotals } from '../data.ts'

export const mealSlots = ['breakfast', 'lunch', 'dinner', 'snacks'] as const
export type MealSlot = typeof mealSlots[number]
export const slotLabels: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' }
export const isSlot = (value: unknown): value is MealSlot => (mealSlots as readonly unknown[]).includes(value)

/** Entries saved before 2.5 have no slot. Use a clear name, otherwise they belong to Snacks. */
export function slotOf(meal: Pick<Meal, 'name'> & { slot?: MealSlot }): MealSlot {
  if (meal.slot) return meal.slot
  const name = meal.name.toLowerCase()
  if (/\bbreakfast\b/.test(name)) return 'breakfast'
  if (/\blunch\b/.test(name)) return 'lunch'
  if (/\bdinner\b|\bsupper\b/.test(name)) return 'dinner'
  return 'snacks'
}

/** Slot suggested for a new entry from the local clock. */
export function slotForTime(date = new Date()): MealSlot {
  const minutes = date.getHours() * 60 + date.getMinutes()
  if (minutes < 10 * 60 + 30) return 'breakfast'
  if (minutes < 15 * 60) return 'lunch'
  if (minutes < 21 * 60) return 'dinner'
  return 'snacks'
}

/** Latest logged foods, one per name, newest day first. */
export function recentMeals(meals: readonly Meal[], limit = 8): Meal[] {
  const seen = new Set<string>()
  const sorted = [...meals].sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id))
  const result: Meal[] = []
  for (const meal of sorted) {
    const key = meal.name.trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(meal)
    if (result.length >= limit) break
  }
  return result
}

export type SlotGroup = { slot: MealSlot; meals: Meal[]; totals: Totals }
export function groupBySlot(meals: readonly Meal[]): SlotGroup[] {
  return mealSlots.map(slot => {
    const inSlot = meals.filter(meal => slotOf(meal) === slot)
    return { slot, meals: inSlot, totals: mealTotals(inSlot) }
  })
}

export type Energy = { consumed: number; target?: number; remaining?: number; over?: number; burned?: number }
export function energySummary(consumed: number, target: number | undefined, burned: number | undefined): Energy {
  const hasTarget = target !== undefined && target > 0
  return {
    consumed,
    target: hasTarget ? target : undefined,
    remaining: hasTarget ? Math.max(0, target - consumed) : undefined,
    over: hasTarget && consumed > target ? Math.round(consumed - target) : undefined,
    burned: burned !== undefined && burned > 0 ? burned : undefined,
  }
}

export const barPercent = (value: number, target: number | undefined) =>
  target && target > 0 ? Math.min(100, Math.max(0, Math.round(value / target * 100))) : 0
