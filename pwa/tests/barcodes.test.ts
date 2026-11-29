import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup } from '../src/backup.ts'
import { initialState, mealTotals } from '../src/data.ts'
import { normalizeBarcode, parseBarcodeProduct, scaleNutrients } from '../src/nutrition/barcodes.ts'

test('normalizes equivalent UPC-A and EAN-13, preserving leading zeroes and validating the checksum', () => {
  assert.equal(normalizeBarcode('0 12345-67890 5'), '0012345678905')
  assert.equal(normalizeBarcode('0012345678905'), '0012345678905')
  assert.equal(normalizeBarcode('5901234123457'), '5901234123457')
  for (const code of ['5901234123458', '012345678904', '12345', '590123412345X', '0005901234123457']) {
    assert.equal(normalizeBarcode(code), undefined, code)
  }
})

test('uses serving facts first and fills missing values from a convertible serving measure', () => {
  const product = parseBarcodeProduct({
    product_name: 'Sample cereal', serving_size: '1 cup (40 g)', product_quantity_unit: 'g',
    nutriments: {
      'energy-kcal_serving': 155, 'energy-kcal_100g': 385, proteins_100g: '12.5',
      carbohydrates_serving: 0, carbohydrates_100g: 75, fat_100g: -3,
    },
  })
  assert.deepEqual(product, {
    name: 'Sample cereal', serving: '1 cup (40 g)', nutrients: { calories: 155, protein: 5, carbs: 0 },
  })
  assert.deepEqual(scaleNutrients(product.nutrients, 0.5), { calories: 77.5, protein: 2.5, carbs: 0 })
})

test('uses per-100 g or mL when serving conversion is unavailable and converts kJ to kcal', () => {
  const drink = parseBarcodeProduct({
    product_name_en: 'Sample drink', serving_size: '1 glass', product_quantity_unit: 'ml',
    nutriments: { energy_100g: 209.2, carbohydrates_100g: 12, proteins_100g: '' },
  })
  assert.equal(drink.name, 'Sample drink')
  assert.equal(drink.serving, '100 ml')
  assert.deepEqual(scaleNutrients(drink.nutrients, 1), { calories: 50, carbs: 12 })

  assert.deepEqual(parseBarcodeProduct({
    product_name: 'Sample soup', serving_size: '50 g', product_quantity_unit: 'ml',
    nutriments: { proteins_100g: 4 },
  }), { name: 'Sample soup', serving: '100 ml', nutrients: { protein: 4 } })
  assert.deepEqual(parseBarcodeProduct({
    product_name: 'Sample food', nutriments: { proteins_serving: 0, proteins_100g: 4 },
  }), { name: 'Sample food', serving: '100 g', nutrients: { protein: 4 } })
})

test('keeps unlisted nutrients absent and backs up scanned portions in the existing meal format', () => {
  const product = parseBarcodeProduct({
    product_name: 'Sample snack', serving_size: '1 piece',
    nutriments: { carbohydrates_serving: 7, proteins_serving: null, fat_serving: false },
  })
  const state = initialState()
  const entry = { id: 'synthetic-scan', day: '2025-11-25', name: product.name, ...scaleNutrients(product.nutrients, 1.5) }
  state.personal.meals.push(entry)
  const backup = decodeBackup(encodeBackup(state))
  assert.deepEqual(backup.personal.meals, [{ id: 'synthetic-scan', day: '2025-11-25', name: 'Sample snack', carbs: 10.5 }])
  assert.deepEqual(mealTotals(backup.personal.meals), { calories: 0, protein: 0, carbs: 10.5, fat: 0 })
  assert.equal(backup.sample.meals.length, 3)
})
