import assert from 'node:assert/strict'
import test from 'node:test'
import { initialState, loadState } from '../src/data.ts'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { hydrationSummary, hydrationTotal, mlPerGallon, toWaterMl, waterLabel } from '../src/nutrition/hydration.ts'
import { perRecipeServing, scaleFood, type Food, type Recipe } from '../src/nutrition/savedFoods.ts'
import { demoBody } from '../src/data.ts'

const food: Food = { id: 'food-1', name: 'Sample food', serving: '1 cup', calories: 120, protein: 5, micros: { iron: 3, calcium: 0 } }
const recipe: Recipe = {
  id: 'recipe-1', name: 'Sample recipe', yield: 4,
  ingredients: [{ food, servings: 2 }, { food: { ...food, id: 'food-2', calories: 60, protein: undefined, micros: { iron: 1 } }, servings: 2 }],
}

test('reads legacy gallons without rewriting them and adds new water in a canonical unit', () => {
  const legacy = initialState()
  legacy.personal.days['2025-11-25'] = { water: .25, steps: 1300 }
  const restored = decodeBackup(encodeBackup(legacy))
  const day = restored.personal.days['2025-11-25']
  assert.deepEqual(loadState({ getItem: () => JSON.stringify(legacy) }), legacy)
  assert.deepEqual(day, { water: .25, steps: 1300 })
  assert.equal(waterLabel(hydrationTotal(day), 'oz'), '32 fl oz')
  day.waterEntries = [{ id: 'water-1', ml: toWaterMl(8, 'oz') }]
  assert.equal(waterLabel(hydrationTotal(day), 'oz'), '40 fl oz')
  assert.equal(waterLabel(hydrationTotal(day), 'ml'), '1,182.9 mL')
})

test('hydration estimates are adult-only and yield to legacy goals, edits, or no target', () => {
  assert.equal(hydrationSummary({}, 0).targetMl, undefined)
  assert.equal(hydrationSummary({}, 0, { ...demoBody, weightKg: NaN }).targetMl, undefined)
  assert.equal(hydrationSummary({}, 0, { ...demoBody, age: 17 }).targetMl, undefined)
  assert.equal(hydrationSummary({}, 0, demoBody).targetMl, 2400)
  assert.equal(hydrationSummary({}, 0, demoBody).estimated, true)
  assert.equal(hydrationSummary({}, .5, demoBody).targetMl, mlPerGallon / 2)
  assert.deepEqual(hydrationSummary({}, 0, demoBody, { unit: 'ml', targetMl: 1500 }), {
    unit: 'ml', totalMl: 0, targetMl: 1500, estimated: false, hasEntries: false,
  })
  assert.equal(hydrationSummary({}, 1, demoBody, { unit: 'oz', targetMl: 0 }).targetMl, 0)
})

test('recipe totals respect yield and keep unreported nutrients absent', () => {
  assert.deepEqual(perRecipeServing(recipe), { calories: 90, micros: { iron: 2 } })
  assert.deepEqual(scaleFood(perRecipeServing(recipe), 1.5), { calories: 135, micros: { iron: 3 } })
  assert.deepEqual(scaleFood(food, .5), { calories: 60, protein: 2.5, micros: { iron: 1.5, calcium: 0 } })
})

test('version 1 backup validates and preserves optional water entries, settings, foods, and recipes', () => {
  const state = initialState()
  state.personal.days['2025-11-25'] = { water: .25, waterEntries: [{ id: 'water-1', ml: 250 }] }
  state.personal.hydration = { unit: 'oz', targetMl: 0 }
  state.personal.foods = [food]
  state.personal.recipes = [recipe]
  const backup = JSON.parse(encodeBackup(state))
  assert.equal(backup.version, 1)
  assert.deepEqual(decodeBackup(JSON.stringify(backup)), JSON.parse(JSON.stringify(state)))
  for (const change of [
    journal => journal.days['2025-11-25'].waterEntries.push({ id: 'water-1', ml: 200 }),
    journal => { journal.recipes[0].yield = 0 },
    journal => { journal.recipes[0].ingredients[0].food.micros.iron = -1 },
    journal => { journal.hydration.unit = 'gal' },
  ] satisfies ((journal: typeof state.personal) => void)[]) {
    const copy = structuredClone(backup)
    change(copy.state.personal)
    assert.throws(() => decodeBackup(JSON.stringify(copy)), /invalid journal data/)
  }
})
