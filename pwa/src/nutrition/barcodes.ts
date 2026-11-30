import { nutrients, type Totals } from '../data.ts'
import { fromGrams, microDefs, scaleMicros, type Micros } from './micronutrients.ts'

export const foodFactsOrigin = 'https://world.openfoodfacts.org'
const productFields = 'product_name,product_name_en,serving_size,serving_quantity,serving_quantity_unit,product_quantity_unit,nutriments'

export type BarcodeProduct = {
  name: string
  serving: string
  nutrients: Partial<Totals>
  // Vitamins and minerals Open Food Facts lists for the same basis. Absent means not listed.
  micros?: Micros
}

export function normalizeBarcode(input: string) {
  const code = input.replace(/[\s-]/g, '')
  if (!/^\d{12,13}$/.test(code)) return
  const checksum = [...code].reverse().reduce((sum, digit, index) =>
    sum + Number(digit) * (index % 2 === 0 ? 1 : 3), 0)
  if (checksum % 10 === 0) return code.padStart(13, '0')
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
function amount(value: unknown) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d+)?$/.test(value.trim()))) return
  const number = Number(value)
  if (Number.isFinite(number) && number >= 0) return number
}

function metricUnit(value: unknown) {
  const unit = text(value).toLowerCase()
  return unit === 'g' || unit === 'ml' ? unit : undefined
}

function servingMeasure(product: Record<string, unknown>, label: string) {
  const unit = metricUnit(product.serving_quantity_unit)
  const quantity = amount(product.serving_quantity)
  if (unit && quantity) return { unit, quantity }

  const match = /^(\d+(?:[.,]\d+)?)\s*(g|ml)(?:\s*\([^)]*\))?$/i.exec(label)
    ?? /\((\d+(?:[.,]\d+)?)\s*(g|ml)\)$/i.exec(label)
  if (!match) return
  const parsed = Number(match[1].replace(',', '.'))
  if (parsed > 0 && Number.isFinite(parsed)) return { unit: metricUnit(match[2]), quantity: parsed }
}

const nutrientKeys = { calories: 'energy-kcal', protein: 'proteins', carbs: 'carbohydrates', fat: 'fat' } as const
function readNutrients(data: Record<string, unknown>, basis: 'serving' | '100g') {
  const values: Partial<Totals> = {}
  for (const key of nutrients) {
    const direct = amount(data[nutrientKeys[key] + '_' + basis])
    if (direct !== undefined) {
      values[key] = direct
    } else if (key === 'calories') {
      const energy = amount(data['energy-kj_' + basis]) ?? amount(data['energy_' + basis])
      if (energy !== undefined) values.calories = energy / 4.184
    }
  }
  return values
}

function readMicros(data: Record<string, unknown>, basis: 'serving' | '100g'): Micros {
  const values: Micros = {}
  for (const { key, off } of microDefs) {
    const grams = amount(data[off + '_' + basis])
    if (grams !== undefined) values[key] = fromGrams(key, grams)
  }
  return values
}
const withMicros = (base: Omit<BarcodeProduct, 'micros'>, micros: Micros): BarcodeProduct =>
  Object.keys(micros).length ? { ...base, micros: scaleMicros(micros, 1) } : base

export function parseBarcodeProduct(product: unknown): BarcodeProduct {
  const item = record(product)
  const name = (text(item.product_name_en) || text(item.product_name) || 'Unnamed product').slice(0, 100)
  const label = text(item.serving_size).slice(0, 120)
  const facts = record(item.nutriments)
  const perServing = readNutrients(facts, 'serving')
  const perHundred = readNutrients(facts, '100g')
  const measure = servingMeasure(item, label)
  // Open Food Facts uses the 100g suffix for values per 100 g or 100 mL.
  const packageUnit = metricUnit(item.product_quantity_unit)
  const unit = packageUnit ?? measure?.unit ?? 'g'
  const canScale = measure && measure.unit === unit
  const basis = label || (measure ? measure.quantity + ' ' + measure.unit : 'Size not provided')

  const microsServing = readMicros(facts, 'serving')
  const microsHundred = readMicros(facts, '100g')

  if (canScale) {
    return withMicros({
      name,
      serving: basis,
      nutrients: { ...multiply(perHundred, measure.quantity / 100), ...perServing },
    }, { ...scaleMicros(microsHundred, measure.quantity / 100), ...microsServing })
  }
  if ((label || measure) && Object.keys(perServing).length) return withMicros({ name, serving: basis, nutrients: perServing }, microsServing)
  if (Object.keys(perHundred).length) return withMicros({ name, serving: '100 ' + unit, nutrients: perHundred }, microsHundred)
  return withMicros({ name, serving: basis, nutrients: perServing }, microsServing)
}

function multiply(values: Partial<Totals>, servings: number, round = (value: number) => value) {
  const scaled: Partial<Totals> = {}
  for (const key of nutrients) {
    const value = values[key]
    if (value !== undefined) {
      const total = value * servings
      if (Number.isFinite(total)) scaled[key] = round(total)
    }
  }
  return scaled
}

export function scaleNutrients(values: Partial<Totals>, servings: number) {
  return multiply(values, servings, total => Number(total.toFixed(2)))
}

export async function searchFoodFacts(query: string, signal: AbortSignal): Promise<BarcodeProduct[]> {
  const terms = query.trim()
  if (terms.length < 2) return []
  const url = new URL('/cgi/search.pl', foodFactsOrigin)
  url.searchParams.set('search_terms', terms)
  url.searchParams.set('search_simple', '1')
  url.searchParams.set('action', 'process')
  url.searchParams.set('json', '1')
  url.searchParams.set('page_size', '8')
  url.searchParams.set('fields', productFields)
  const response = await fetch(url, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'X-User-Agent': 'Atlas/3 (https://github.com/vvsraq/atlas)' },
  })
  if (!response.ok) throw new Error('Food search failed')
  const result = record(await response.json())
  const products = Array.isArray(result.products) ? result.products : []
  return products.slice(0, 8).map(item => parseBarcodeProduct(item)).filter(item => item.name !== 'Unnamed product' || item.nutrients.calories !== undefined)
}

export async function findBarcodeProduct(code: string, signal: AbortSignal) {
  const url = new URL('/api/v2/product/' + code + '.json', foodFactsOrigin)
  url.searchParams.set('fields', productFields)
  const response = await fetch(url, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'X-User-Agent': 'Atlas/2.4 (https://github.com/vvsraq/atlas)' },
  })
  if (response.status === 404) return
  if (!response.ok) throw new Error('Product lookup failed')
  const result = record(await response.json())
  if (result.status === 0) return
  if (result.status !== 1 || !Object.keys(record(result.product)).length) {
    throw new Error('Unexpected product response')
  }
  return parseBarcodeProduct(result.product)
}
