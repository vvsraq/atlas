import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const dialog = page => page.getByRole('dialog')
const ean = '5901234123457'
const origin = 'https://world.openfoodfacts.org'
const product = {
  status: 1,
  product: {
    product_name: 'Synthetic yogurt', serving_size: '150 g', serving_quantity: 150, serving_quantity_unit: 'g', product_quantity_unit: 'g',
    nutriments: {
      'energy-kcal_serving': 90, proteins_serving: 6, carbohydrates_serving: 12, fat_serving: 2,
      calcium_serving: 0.26, 'vitamin-d_serving': 0.0000025, sodium_serving: 0.08,
    },
  },
}

// All lookups are stubbed in the page, and anything that escapes the stub is blocked.
async function mockLookup(page) {
  await page.context().route(origin + '/**', route => route.abort())
  await page.addInitScript(() => {
    // No camera in tests: the scanner falls back to typing the barcode.
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new DOMException('denied', 'NotAllowedError')) }, configurable: true })
  })
  await page.addInitScript(({ origin, product }) => {
    const fetch = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = new URL(String(input), location.href)
      return url.origin === origin ? Response.json(product) : fetch(input, init)
    }
  }, { origin, product })
}

async function openMyJournal(page) {
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
}

const overflow = page => page.evaluate(() => {
  const wide = [...document.querySelectorAll('.nutrition *')].filter(node => {
    const box = node.getBoundingClientRect()
    return box.width > 0 && (box.right > innerWidth + 0.5 || box.left < -0.5)
  })
  return { page: document.documentElement.scrollWidth - innerWidth, wide: wide.map(node => node.className || node.tagName).slice(0, 5) }
})

for (const { width, theme, wide } of [
  { width: 390, theme: 'dark' }, { width: 320, theme: 'dark' }, { width: 390, theme: 'light' }, { width: 320, theme: 'light', wide: true },
]) {
  test(`the demo diary fits at ${width}px in ${theme}${wide ? ' with a wide font' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('./#/nutrition')
    if (wide) await page.addStyleTag({ content: '*{font-family:"DejaVu Sans",sans-serif !important}' })
    const energy = page.locator('.energy')
    await expect(energy.getByText('Consumed')).toBeVisible()
    await expect(energy.locator('dd').nth(0)).toHaveText('2,340 kcal')
    await expect(energy.locator('dd').nth(1)).toHaveText('2,800 kcal')
    await expect(energy.getByText('Burned')).toBeVisible()
    await expect(energy.locator('dt', { hasText: 'Remaining' })).toBeVisible()
    await expect(page.locator('.macro-bars')).toContainText('Protein')
    await expect(page.locator('.macro-bars')).toContainText('165 g / 180 g · 92%')
    for (const slot of ['Breakfast', 'Lunch', 'Dinner', 'Snacks']) await expect(page.locator('.diary').getByRole('heading', { name: slot })).toBeVisible()
    await expect(page.locator('.diary-group[data-slot="breakfast"]')).toContainText('620 kcal')
    await expect(page.locator('.diary-group[data-slot="snacks"]')).toContainText('Nothing logged.')
    const micro = page.locator('.micro-panel')
    await expect(micro.locator('li', { hasText: 'Calcium' })).toContainText('860 mg · 66%')
    await expect(micro.locator('li', { hasText: 'Zinc' })).toContainText('No data')
    await expect(micro.locator('li', { hasText: 'Vitamin D' })).toContainText('Listed by 1 of 3 entries')
    await expect(micro).toContainText('not zero')
    expect(await overflow(page)).toEqual({ page: 0, wide: [] })
  })
}

test('a new journal shows no targets until measurements are entered, then estimates that can be edited', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openMyJournal(page)
  await page.goto('./#/nutrition')
  const energy = page.locator('.energy')
  await expect(energy.locator('dd').nth(1)).toHaveText('Not set')
  await expect(energy.getByText('Burned')).toHaveCount(0)
  await expect(page.locator('.micro-panel')).toContainText('No vitamin or mineral data')
  await button(energy, 'Set up targets').click()
  const sheet = dialog(page)
  await expect(sheet.getByRole('heading', { name: 'Body and targets' })).toBeVisible()
  await expect(sheet).toContainText('not medical advice')
  await sheet.getByLabel('Units').selectOption('metric')
  await sheet.getByLabel('Height (cm)').fill('180')
  await sheet.getByLabel('Weight (kg)').fill('80')
  await expect(sheet.getByRole('status')).toContainText('Enter height, weight and age')
  await sheet.getByLabel('Age').fill('30')
  await sheet.getByLabel('Sex used in the formula').selectOption('male')
  await sheet.getByLabel('Activity level').selectOption('moderate')
  await expect(sheet.getByRole('status')).toContainText('Estimate: 2,760 kcal')
  await expect(sheet.getByRole('status')).toContainText('Protein 128 g')
  await sheet.getByLabel('Goal (optional)').selectOption('lose')
  await expect(sheet.getByRole('status')).toContainText('Estimate: 2,260 kcal')
  await sheet.getByLabel('Goal (optional)').selectOption('')
  await sheet.getByLabel('Age').fill('3')
  await button(sheet, 'Save Targets').click()
  await expect(sheet.getByRole('alert')).toContainText('Check your measurements')
  await sheet.getByLabel('Age').fill('30')
  await button(sheet, 'Save Targets').click()
  await expect(sheet).toBeHidden()
  await expect(energy.locator('dd').nth(1)).toHaveText('2,760 kcal')
  await expect(energy).toContainText('Estimated from your measurements. Not medical advice.')

  await page.reload()
  await expect(energy.locator('dd').nth(1)).toHaveText('2,760 kcal')
  await button(energy, 'Edit targets').click()
  await expect(sheet.getByLabel('Height (cm)')).toHaveValue('180')
  await sheet.getByLabel('Calories (kcal)', { exact: true }).fill('2400')
  await button(sheet, 'Save Targets').click()
  await expect(energy.locator('dd').nth(1)).toHaveText('2,400 kcal')
  await expect(energy).toContainText('Edited target.')
  await expect(energy.locator('dt', { hasText: 'Remaining' })).toBeVisible()
})

test('entries can be logged into a meal group with vitamins left blank as no data', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openMyJournal(page)
  await page.goto('./#/nutrition')
  await button(page.locator('.diary'), 'Add to Lunch').click()
  const sheet = dialog(page)
  await expect(sheet.getByLabel('Meal group')).toHaveValue('lunch')
  await sheet.getByLabel('Meal name').fill('Synthetic bowl')
  await sheet.getByLabel('Calories (kcal)', { exact: true }).fill('500')
  await sheet.getByText('Vitamins and minerals (optional)').click()
  await sheet.getByLabel('Vitamin C (mg)').fill('45')
  await sheet.getByLabel('Iron (mg)').fill('0')
  await button(sheet, 'Save Meal').click()
  const lunch = page.locator('.diary-group[data-slot="lunch"]')
  await expect(lunch).toContainText('Synthetic bowl')
  await expect(lunch).toContainText('500 kcal')
  const micro = page.locator('.micro-panel')
  await expect(micro.locator('li', { hasText: 'Vitamin C' })).toContainText('45 mg')
  await expect(micro.locator('li', { hasText: 'Iron' })).toContainText('0 mg')
  await expect(micro.locator('li', { hasText: 'Zinc' })).toContainText('No data')
  await page.reload()
  await expect(page.locator('.diary-group[data-slot="lunch"]')).toContainText('Synthetic bowl')
  await lunch.getByRole('button', { name: /^Synthetic bowl/ }).click()
  await expect(dialog(page)).toContainText('Lunch')
  await expect(dialog(page)).toContainText('Vitamin C')
  await button(dialog(page), 'Edit Meal').click()
  await expect(dialog(page).getByLabel('Meal group')).toHaveValue('lunch')
  await dialog(page).getByLabel('Meal group').selectOption('dinner')
  await button(dialog(page), 'Save Meal').click()
  await expect(page.locator('.diary-group[data-slot="dinner"]')).toContainText('Synthetic bowl')
  await expect(page.locator('.micro-panel li', { hasText: 'Vitamin C' })).toContainText('45 mg')
})

test('a scanned product keeps its meal group and the vitamins and minerals it lists', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await mockLookup(page)
  await openMyJournal(page)
  await page.goto('./#/nutrition')
  await button(page, 'Scan').click()
  const sheet = dialog(page)
  await sheet.getByRole('textbox', { name: 'Barcode' }).fill(ean)
  await button(sheet, 'Look up barcode').click()
  await expect(sheet.getByRole('heading', { name: 'Synthetic yogurt' })).toBeVisible()
  await expect(sheet).toContainText('3 vitamin and mineral values listed')
  await sheet.getByLabel('Meal group').selectOption('breakfast')
  await sheet.getByLabel('Servings').fill('2')
  await button(sheet, 'Add to today’s log').click()
  await expect(sheet).toBeHidden()
  const breakfast = page.locator('.diary-group[data-slot="breakfast"]')
  await expect(breakfast).toContainText('Synthetic yogurt')
  await expect(breakfast).toContainText('Scanned product')
  await expect(breakfast).toContainText('180 kcal')
  const micro = page.locator('.micro-panel')
  await expect(micro.locator('li', { hasText: 'Calcium' })).toContainText('520 mg')
  await expect(micro.locator('li', { hasText: 'Vitamin D' })).toContainText('5 µg')
  await expect(micro.locator('li', { hasText: 'Iron' })).toContainText('No data')
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('atlas.os.react.v1')).personal.meals[0])
  expect(stored).toMatchObject({ slot: 'breakfast', source: 'barcode', micros: { calcium: 520, vitaminD: 5, sodium: 160 } })
  expect(await overflow(page)).toEqual({ page: 0, wide: [] })
})

test('a journal saved by 2.4 loads untouched and sorts old entries into meal groups', async ({ page }) => {
  const legacy = JSON.stringify({
    demo: false, reminders: false, preference: '', profile: { name: '', handle: '', bio: '' },
    goals: { steps: 0, calories: 0, protein: 0, carbs: 0, fat: 0, sleep: 0, water: 0 },
    sample: { meals: [], workouts: [], days: {}, chats: [] },
    personal: {
      meals: [
        { id: 'a', day: new Date().toLocaleDateString('en-CA'), name: 'Breakfast eggs', calories: 300 },
        { id: 'b', day: new Date().toLocaleDateString('en-CA'), name: 'Synthetic oat drink', calories: 120, carbs: 16 },
      ], workouts: [], days: {}, chats: [],
    },
  })
  await page.addInitScript(raw => { if (!localStorage.getItem('atlas.os.react.v1')) localStorage.setItem('atlas.os.react.v1', raw) }, legacy)
  await page.goto('./#/nutrition')
  await expect(page.locator('.diary-group[data-slot="breakfast"]')).toContainText('Breakfast eggs')
  await expect(page.locator('.diary-group[data-slot="snacks"]')).toContainText('Synthetic oat drink')
  await expect(page.locator('.energy dd').nth(0)).toHaveText('420 kcal')
  await expect(page.locator('.micro-panel')).toContainText('No vitamin or mineral data')
  expect(await page.evaluate(() => localStorage.getItem('atlas.os.react.v1'))).toBe(legacy)
})
