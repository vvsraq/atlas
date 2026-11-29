import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

const dialog = page => page.getByRole('dialog')
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const hydration = page => page.getByRole('region', { name: 'Hydration', exact: true })
const destination = '2025-11-25'
const yesterday = '2025-11-24'
const sourceMeals = [
  { id: 'legacy-breakfast', day: yesterday, name: 'Synthetic breakfast', calories: 100, micros: { iron: 2 } },
  { id: 'legacy-dinner', day: yesterday, name: 'Synthetic dinner', calories: 200 },
]

function legacyJournal() {
  return {
    demo: false,
    profile: { name: '', handle: '', bio: '' },
    preference: '', reminders: false,
    goals: { calories: 0, protein: 0, carbs: 0, fat: 0, steps: 0, sleep: 0, water: 0 },
    body: { units: 'imperial', heightCm: 180, weightKg: 80, age: 26, sex: 'male', activity: 'light' },
    sample: { meals: [], workouts: [], days: {}, chats: [] },
    personal: { meals: sourceMeals, workouts: [], days: { [destination]: { water: .25 }, [yesterday]: { water: .125 } }, chats: [] },
  }
}

async function fixture(page, width, theme, preload) {
  await page.context().route('https://world.openfoodfacts.org/**', route => route.abort())
  await page.setViewportSize({ width, height: width === 320 ? 680 : 844 })
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
  await page.clock.setFixedTime(new Date(2025, 10, 25, 12))
  if (preload) await page.addInitScript(state => {
    const key = 'atlas.os.react.v1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
  }, legacyJournal())
  await page.goto(preload ? './#/nutrition' : './#/settings')
}

async function checkWidth(page, scope, width) {
  await expect(scope).toBeVisible()
  expect(await scope.evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
}

for (const [width, theme] of [[320, 'dark'], [390, 'light'], [320, 'light'], [390, 'dark']]) {
  test(`restores legacy hydration, adds water, and edits the target at ${width}px in ${theme}`, async ({ page }) => {
    await fixture(page, width, theme, false)
    await button(page, 'Export or restore journal').click()
    await dialog(page).locator('input[type=file]').setInputFiles({
      name: 'synthetic-2.5-backup.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: 'atlas-os-backup', version: 1, state: legacyJournal() })),
    })
    await button(dialog(page), 'Restore backup').click()
    await expect(dialog(page)).toBeHidden()
    await page.getByRole('navigation', { name: 'Journal tools' }).getByRole('link', { name: 'Nutrition' }).click()
    await expect(hydration(page)).toContainText('32 fl oz')
    await expect(hydration(page)).toContainText('Estimated target')
    await expect(hydration(page)).toContainText('81.2 fl oz')
    await page.getByRole('link', { name: 'Atlas™ Home' }).click()
    await expect(page.getByRole('button', { name: /^Hydration/ })).toHaveAccessibleName(/est\. 81\.2 fl oz.*Target not reached/)
    await page.getByRole('navigation', { name: 'Journal tools' }).getByRole('link', { name: 'Nutrition' }).click()
    await checkWidth(page, hydration(page), width)
    await button(hydration(page), 'Log water').click()
    await dialog(page).getByLabel('Amount (fl oz)').fill('8')
    await checkWidth(page, dialog(page), width)
    await button(dialog(page), 'Add water').click()
    await expect(dialog(page)).toContainText('40 fl oz logged')
    await button(dialog(page), 'Close').click()
    await button(hydration(page), 'Hydration settings').click()
    await dialog(page).getByLabel('Water units').selectOption('ml')
    await dialog(page).getByRole('combobox', { name: 'Water target', exact: true }).selectOption('custom')
    await dialog(page).getByLabel('Daily water target (mL)').fill('2000')
    await button(dialog(page), 'Save hydration settings').click()
    await expect(hydration(page)).toContainText('1,182.9 mL')
    await expect(hydration(page)).toContainText('59% of target')
    await expect(hydration(page)).not.toContainText('Estimated target')
    await page.reload()
    await expect(hydration(page)).toContainText('59% of target')
    await page.getByRole('link', { name: 'Profile and settings' }).click()
    await page.getByRole('link', { name: 'Profile', exact: true }).click()
    await button(page, 'Edit Goals').click()
    const waterGoal = dialog(page).getByLabel('Water goal (mL)')
    await expect(waterGoal).toHaveValue('2000')
    await waterGoal.fill('1000')
    await button(dialog(page), 'Save Goals').click()
    await page.getByRole('link', { name: 'Atlas™ Home' }).click()
    const homeWater = page.getByRole('button', { name: /^Hydration/ })
    await expect(homeWater).toHaveAccessibleName(/1,000 mL.*1,182.9 mL logged.*Target reached/)
    await expect(homeWater.locator('.tabler-icon-circle-check')).toBeVisible()
    await homeWater.click()
    await button(dialog(page), 'Remove water entry 1').click()
    await button(dialog(page), 'Remove entry').click()
    await expect(dialog(page)).toContainText('946.4 mL logged')
    await button(dialog(page), 'Close').click()
    await expect(homeWater).toHaveAccessibleName(/1,000 mL.*946.4 mL logged.*Target not reached/)
    await expect(homeWater.locator('.tabler-icon-circle-check')).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Journal tools' }).getByRole('link', { name: 'Nutrition' }).click()
    await expect(hydration(page)).toContainText('95% of target')
  })
}

for (const [width, theme] of [[320, 'light'], [390, 'dark'], [320, 'dark'], [390, 'light']]) {
  test(`logs a recipe and copies a meal or day at ${width}px in ${theme}`, async ({ page }) => {
    await fixture(page, width, theme, true)
    const sheet = dialog(page)
    const breakfast = page.locator('[data-slot=breakfast]')
    const lunch = page.locator('[data-slot=lunch]')
    const dinner = page.locator('[data-slot=dinner]')
    await button(page, 'Saved foods').click()
    await button(sheet, 'New custom food').click()
    await sheet.getByLabel('Food name').fill('Synthetic oats')
    await sheet.getByLabel('Serving size').fill('1 cup')
    await sheet.getByLabel('Calories (kcal)').fill('120')
    await sheet.getByLabel('Protein (g)').fill('6')
    await checkWidth(page, sheet, width)
    await button(sheet, 'Save food').click()
    await button(sheet, 'New recipe').click()
    await sheet.getByLabel('Recipe name').fill('Synthetic oat bowl')
    await sheet.getByLabel('Recipe yield (servings)').fill('4')
    await sheet.getByLabel('Choose a saved food').selectOption({ label: 'Synthetic oats' })
    await button(sheet, 'Add ingredient').click()
    await sheet.getByLabel('Ingredient servings').fill('2')
    await checkWidth(page, sheet, width)
    await button(sheet, 'Save recipe').click()
    await button(sheet, 'Log Synthetic oat bowl').click()
    await expect(sheet.getByText('60 kcal per serving')).toBeVisible()
    await sheet.getByLabel('Servings', { exact: true }).fill('1.5')
    await sheet.getByLabel('Meal group').selectOption('lunch')
    await button(sheet, 'Add to diary').click()
    await expect(lunch).toContainText('Synthetic oat bowl')
    await expect(lunch).toContainText('90 kcal')
    await button(page, 'Copy meals').click()
    await expect(sheet.getByLabel('Copy from')).toHaveValue(yesterday)
    await sheet.getByLabel('Copy from').fill('2025-11-23')
    await expect(button(sheet, 'Copy to selected date')).toBeDisabled()
    await sheet.getByLabel('Copy from').fill(yesterday)
    await sheet.getByLabel('What to copy').selectOption('breakfast')
    await expect(sheet).not.toContainText('Synthetic dinner')
    await checkWidth(page, sheet, width)
    await button(sheet, 'Copy to selected date').click()
    await expect(breakfast).toContainText('Synthetic breakfast')
    await expect(dinner).toContainText('Nothing logged')
    await button(page, 'Copy meals').click()
    await expect(sheet).toContainText('2 entries')
    await button(sheet, 'Copy to selected date').click()
    await expect(dinner).toContainText('Synthetic dinner')
    await page.reload()
    await expect(lunch).toContainText('Synthetic oat bowl')
    const journal = await page.evaluate(() => JSON.parse(localStorage.getItem('atlas.os.react.v1')).personal)
    expect(journal.meals.filter(meal => meal.day === yesterday)).toEqual(sourceMeals)
    const copies = journal.meals.filter(meal => meal.day === destination)
    expect(copies).toHaveLength(4)
    expect(new Set(journal.meals.map(meal => meal.id)).size).toBe(6)
    expect(copies.find(meal => meal.name === 'Synthetic breakfast').micros).toEqual({ iron: 2 })
    expect(journal.days[destination]).toEqual({ water: .25 })

    await button(page, 'Copy meals').click()
    await sheet.getByLabel('Copy to').fill(yesterday)
    await expect(button(sheet, 'Copy to selected date')).toBeDisabled()
    await sheet.getByLabel('Copy to').fill('2025-11-23')
    await button(sheet, 'Copy to selected date').click()
    await expect(button(page, 'Sun 23')).toHaveAttribute('aria-pressed', 'true')
    await expect(dinner).toContainText('Synthetic dinner')
    await button(page, 'Tue 25').click()

    await button(page, 'Saved foods').click()
    await button(sheet, 'Delete Synthetic oats').click()
    await button(sheet, 'Delete').click()
    await expect(sheet.getByText('Synthetic oat bowl', { exact: true })).toBeVisible()
    await button(sheet, 'Log Synthetic oat bowl').click()
    await expect(sheet.getByText('60 kcal per serving')).toBeVisible()
    await button(sheet, 'Close').click()
    await expect(lunch).toContainText('90 kcal')
  })
}
