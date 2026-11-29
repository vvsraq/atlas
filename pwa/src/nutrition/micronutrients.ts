// Vitamins and minerals Atlas can read from Open Food Facts, with labelling reference values.
// Open Food Facts stores these in grams, so each entry carries the factor to its display unit.
export type MicroUnit = 'g' | 'mg' | 'µg'
export type MicroGroup = 'Vitamins' | 'Minerals' | 'Fiber'

export const microDefs = [
  { key: 'vitaminA', label: 'Vitamin A', off: 'vitamin-a', unit: 'µg', group: 'Vitamins', reference: 900 },
  { key: 'vitaminC', label: 'Vitamin C', off: 'vitamin-c', unit: 'mg', group: 'Vitamins', reference: 90 },
  { key: 'vitaminD', label: 'Vitamin D', off: 'vitamin-d', unit: 'µg', group: 'Vitamins', reference: 20 },
  { key: 'vitaminE', label: 'Vitamin E', off: 'vitamin-e', unit: 'mg', group: 'Vitamins', reference: 15 },
  { key: 'vitaminK', label: 'Vitamin K', off: 'vitamin-k', unit: 'µg', group: 'Vitamins', reference: 120 },
  { key: 'thiamin', label: 'Thiamin (B1)', off: 'vitamin-b1', unit: 'mg', group: 'Vitamins', reference: 1.2 },
  { key: 'riboflavin', label: 'Riboflavin (B2)', off: 'vitamin-b2', unit: 'mg', group: 'Vitamins', reference: 1.3 },
  { key: 'niacin', label: 'Niacin (B3)', off: 'vitamin-pp', unit: 'mg', group: 'Vitamins', reference: 16 },
  { key: 'vitaminB6', label: 'Vitamin B6', off: 'vitamin-b6', unit: 'mg', group: 'Vitamins', reference: 1.7 },
  { key: 'folate', label: 'Folate (B9)', off: 'vitamin-b9', unit: 'µg', group: 'Vitamins', reference: 400 },
  { key: 'vitaminB12', label: 'Vitamin B12', off: 'vitamin-b12', unit: 'µg', group: 'Vitamins', reference: 2.4 },
  { key: 'calcium', label: 'Calcium', off: 'calcium', unit: 'mg', group: 'Minerals', reference: 1300 },
  { key: 'iron', label: 'Iron', off: 'iron', unit: 'mg', group: 'Minerals', reference: 18 },
  { key: 'magnesium', label: 'Magnesium', off: 'magnesium', unit: 'mg', group: 'Minerals', reference: 420 },
  { key: 'phosphorus', label: 'Phosphorus', off: 'phosphorus', unit: 'mg', group: 'Minerals', reference: 1250 },
  { key: 'potassium', label: 'Potassium', off: 'potassium', unit: 'mg', group: 'Minerals', reference: 4700 },
  { key: 'sodium', label: 'Sodium', off: 'sodium', unit: 'mg', group: 'Minerals', reference: 2300 },
  { key: 'zinc', label: 'Zinc', off: 'zinc', unit: 'mg', group: 'Minerals', reference: 11 },
  { key: 'fiber', label: 'Fiber', off: 'fiber', unit: 'g', group: 'Fiber', reference: 28 },
] as const

export type MicroKey = typeof microDefs[number]['key']
export type Micros = Partial<Record<MicroKey, number>>
export const microKeys = microDefs.map(item => item.key) as MicroKey[]
export const microGroups: MicroGroup[] = ['Vitamins', 'Minerals', 'Fiber']
export const microDef = (key: MicroKey) => microDefs.find(item => item.key === key)!
export const isMicroKey = (value: string): value is MicroKey => (microKeys as string[]).includes(value)

const gramsTo = { g: 1, mg: 1_000, 'µg': 1_000_000 } as const
export const fromGrams = (key: MicroKey, grams: number) => grams * gramsTo[microDef(key).unit]

const round = (value: number) => Number(value.toPrecision(4))

export function scaleMicros(values: Micros | undefined, servings: number): Micros {
  const scaled: Micros = {}
  for (const key of microKeys) {
    const value = values?.[key]
    if (value !== undefined && Number.isFinite(value * servings)) scaled[key] = round(value * servings)
  }
  return scaled
}

/** Only entries that report a value count; a missing key means "not reported", never zero. */
export type MicroTotal = { amount: number; reporting: number; entries: number }
export function microTotals(meals: readonly { micros?: Micros }[]): Partial<Record<MicroKey, MicroTotal>> {
  const totals: Partial<Record<MicroKey, MicroTotal>> = {}
  for (const key of microKeys) {
    let amount = 0
    let reporting = 0
    for (const meal of meals) {
      const value = meal.micros?.[key]
      if (value !== undefined) {
        amount += value
        reporting += 1
      }
    }
    if (reporting) totals[key] = { amount: round(amount), reporting, entries: meals.length }
  }
  return totals
}

export const referenceNote =
  'Reference values follow the standard adult labelling values (FDA Daily Values). They are general figures, not personal requirements.'
