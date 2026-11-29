import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { demoDay, initialState, loadState, storageKey, type Meal } from '../src/data.ts'
import { barPercent, energySummary, groupBySlot, slotForTime, slotOf } from '../src/nutrition/diary.ts'
import { fromGrams, microTotals, scaleMicros } from '../src/nutrition/micronutrients.ts'
import { parseBarcodeProduct } from '../src/nutrition/barcodes.ts'
import { activeGoals, calculateTargets, effectiveTargets, validBody, validOverrides, type BodyProfile } from '../src/nutrition/targets.ts'

const body: BodyProfile = { units: 'metric', heightCm: 180, weightKg: 80, age: 30, sex: 'male', activity: 'moderate' }
const noGoals = { calories: 0, protein: 0, carbs: 0, fat: 0 }

test('Mifflin-St Jeor targets follow the activity factor and goal', () => {
  // 10*80 + 6.25*180 - 5*30 + 5 = 1780 resting; x 1.55 = 2759
  const maintain = calculateTargets(body)!
  assert.equal(maintain.bmr, 1780)
  assert.equal(maintain.maintenance, 2760)
  assert.equal(maintain.calories, 2760)
  assert.equal(maintain.protein, 128)
  assert.equal(maintain.fat, 77)
  assert.equal(maintain.carbs, Math.round((2760 - 128 * 4 - 77 * 9) / 4))
  assert.equal(calculateTargets({ ...body, goal: 'lose' })!.calories, 2260)
  assert.equal(calculateTargets({ ...body, goal: 'gain' })!.calories, 3060)
  const female = calculateTargets({ ...body, sex: 'female', heightCm: 165, weightKg: 60, age: 40, activity: 'sedentary', goal: 'lose' })!
  assert.equal(female.bmr, 1270)
  assert.equal(female.calories, 1200, 'never below the 1,200 kcal floor')
})

test('targets stay unset without valid measurements and reject out-of-range values', () => {
  assert.equal(calculateTargets(undefined), undefined)
  assert.equal(calculateTargets({ ...body, age: 5 }), undefined)
  assert.equal(calculateTargets({ ...body, weightKg: Number.NaN }), undefined)
  assert.equal(validBody({ ...body, sex: 'other' }), false)
  const targets = effectiveTargets(noGoals, undefined, undefined)
  assert.equal(targets.calories, undefined)
  assert.deepEqual(targets.micros, {})
  assert.deepEqual(activeGoals({ steps: 5, sleep: 0, water: 0, ...noGoals }, targets).calories, 0)
})

test('an edited target wins over a typed goal, which wins over the estimate', () => {
  const targets = effectiveTargets({ ...noGoals, protein: 150, fat: 70 }, body, { calories: 2500, fat: 60, micros: { calcium: 1000 } })
  assert.deepEqual([targets.calories, targets.protein, targets.fat], [2500, 150, 60])
  assert.equal(targets.source.calories, 'edited')
  assert.equal(targets.source.protein, 'goal')
  assert.equal(targets.source.carbs, 'calculated')
  assert.equal(targets.micros.calcium, 1000)
  assert.equal(targets.micros.iron, 18)
  assert.equal(validOverrides({ calories: 0 }), false)
  assert.equal(validOverrides({ micros: { nope: 1 } }), false)
  assert.equal(validOverrides({ calories: 2000, micros: { iron: 8 } }), true)
})

test('legacy entries land in a meal group by name, otherwise Snacks, and groups sum their entries', () => {
  assert.equal(slotOf({ name: 'Big Breakfast' }), 'breakfast')
  assert.equal(slotOf({ name: 'Lunch' }), 'lunch')
  assert.equal(slotOf({ name: 'Late supper' }), 'dinner')
  assert.equal(slotOf({ name: 'Oat drink' }), 'snacks')
  assert.equal(slotOf({ name: 'Lunch', slot: 'dinner' }), 'dinner')
  assert.equal(slotForTime(new Date(2026, 0, 1, 8)), 'breakfast')
  assert.equal(slotForTime(new Date(2026, 0, 1, 12)), 'lunch')
  assert.equal(slotForTime(new Date(2026, 0, 1, 18)), 'dinner')
  assert.equal(slotForTime(new Date(2026, 0, 1, 22)), 'snacks')
  const meals: Meal[] = [
    { id: 'a', day: demoDay, name: 'Toast', slot: 'breakfast', calories: 100 },
    { id: 'b', day: demoDay, name: 'Tea', calories: 20 },
    { id: 'c', day: demoDay, name: 'Bar', slot: 'snacks', calories: 30 },
  ]
  const groups = groupBySlot(meals)
  assert.deepEqual(groups.map(group => group.slot), ['breakfast', 'lunch', 'dinner', 'snacks'])
  assert.equal(groups[0].totals.calories, 100)
  assert.equal(groups[3].totals.calories, 50)
})

test('energy summary reports remaining or over, and burned only when present', () => {
  assert.deepEqual(energySummary(1500, 2000, undefined), { consumed: 1500, target: 2000, remaining: 500, over: undefined, burned: undefined })
  assert.equal(energySummary(2300, 2000, 0).over, 300)
  assert.equal(energySummary(2300, 2000, 0).burned, undefined)
  assert.equal(energySummary(2300, 2000, 400).burned, 400)
  assert.equal(energySummary(900, undefined, undefined).remaining, undefined)
  assert.equal(barPercent(3000, 2000), 100)
  assert.equal(barPercent(5, undefined), 0)
})

test('micronutrient totals keep missing data distinct from zero', () => {
  const totals = microTotals([{ micros: { calcium: 100, iron: 0 } }, { micros: { calcium: 50 } }, {}])
  assert.deepEqual(totals.calcium, { amount: 150, reporting: 2, entries: 3 })
  assert.deepEqual(totals.iron, { amount: 0, reporting: 1, entries: 3 })
  assert.equal(totals.zinc, undefined)
  assert.deepEqual(scaleMicros({ calcium: 100 }, 1.5), { calcium: 150 })
  assert.equal(fromGrams('vitaminC', 0.0125), 12.5)
})

test('Open Food Facts vitamins and minerals are converted from grams and follow the serving basis', () => {
  const product = parseBarcodeProduct({
    product_name: 'Synthetic cereal', serving_size: '40 g', product_quantity_unit: 'g',
    nutriments: {
      'energy-kcal_100g': 400, proteins_100g: 10,
      calcium_100g: 0.2, 'vitamin-c_100g': 0.05, 'vitamin-d_100g': 0.00001, sodium_serving: 0.12, salt_100g: 3, bogus_100g: 4,
    },
  })
  assert.equal(product.nutrients.calories, 160)
  // 100 g values scale to the 40 g serving; a serving value overrides its 100 g counterpart.
  assert.deepEqual(product.micros, { calcium: 80, vitaminC: 20, vitaminD: 4, sodium: 120 })
  assert.equal(parseBarcodeProduct({ product_name: 'Plain', nutriments: { 'energy-kcal_serving': 50 } }).micros, undefined)
})

test('2.4-shaped backups and journals restore unchanged and old entries gain no fields', () => {
  const old = initialState()
  old.demo = false
  old.personal.meals = [{ id: 'scan', day: '2026-03-01', name: 'Synthetic oat drink', calories: 120, carbs: 16 }]
  const legacy = JSON.stringify({ format: 'atlas-os-backup', version: 1, exportedAt: '2026-03-01T00:00:00.000Z', state: old })
  const restored = decodeBackup(legacy)
  assert.deepEqual(restored.personal.meals, old.personal.meals)
  assert.equal('body' in restored, false)
  assert.equal(slotOf(restored.personal.meals[0]), 'snacks')
  const stored = new Map([[storageKey, JSON.stringify(old)]])
  assert.deepEqual(loadState({ getItem: key => stored.get(key) ?? null }).personal.meals, old.personal.meals)
})

type Draft = { state: {
  body: Record<string, unknown>; targetOverrides: Record<string, unknown>
  personal: { meals: { slot: unknown; source: unknown; micros: Record<string, unknown> }[]; days: Record<string, Record<string, unknown>> }
} }

test('new diary fields round-trip through a backup and malformed ones are rejected', () => {
  const state = initialState()
  state.demo = false
  state.body = body
  state.targetOverrides = { calories: 2400, micros: { iron: 12 } }
  state.personal.meals = [{ id: 'm', day: '2026-03-01', name: 'Scan', slot: 'lunch', source: 'barcode', calories: 10, micros: { calcium: 5 } }]
  state.personal.days['2026-03-01'] = { burned: 300 }
  assert.deepEqual(decodeBackup(encodeBackup(state)), state)
  for (const change of [
    (draft: Draft) => { draft.state.body.sex = 'x' },
    (draft: Draft) => { draft.state.targetOverrides.calories = -1 },
    (draft: Draft) => { draft.state.personal.meals[0].slot = 'brunch' },
    (draft: Draft) => { draft.state.personal.meals[0].micros.calcium = -1 },
    (draft: Draft) => { draft.state.personal.meals[0].micros.unknown = 1 },
    (draft: Draft) => { draft.state.personal.meals[0].source = 'other' },
    (draft: Draft) => { draft.state.personal.days['2026-03-01'].burned = 'many' },
  ]) {
    const draft = JSON.parse(encodeBackup(state)) as Draft
    change(draft)
    assert.throws(() => decodeBackup(JSON.stringify(draft)))
  }
})
