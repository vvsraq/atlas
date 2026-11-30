import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const dialog = page => page.getByRole('dialog')

async function openMyJournal(page) {
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
}

test('impact bars stay empty until a typed goal exists, then use that goal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openMyJournal(page)
  await page.goto('./#/nutrition')
  await button(page, 'Saved foods').click()
  const sheet = dialog(page)
  await sheet.getByLabel('Search foods and recipes').fill('banana')
  await sheet.getByRole('button', { name: 'Banana', exact: true }).click()
  await expect(sheet.getByRole('region', { name: 'Impact on targets' })).toContainText('No goals yet')
  await expect(sheet.getByRole('region', { name: 'Key nutrients' })).toContainText('N/A')
  await expect(sheet.getByRole('region', { name: 'Key nutrients' })).toContainText('Vitamin C')
  await button(sheet, 'Close').click()
  await button(page.locator('.energy'), 'Set up targets').click()
  await sheet.getByLabel('Calories', { exact: true }).fill('2000')
  await sheet.getByLabel('Protein', { exact: true }).fill('100')
  await button(sheet, 'Save goals').click()
  await button(page, 'Saved foods').click()
  await sheet.getByLabel('Search foods and recipes').fill('banana')
  await sheet.getByRole('button', { name: 'Banana', exact: true }).click()
  const impact = sheet.getByRole('region', { name: 'Impact on targets' })
  await expect(impact).toContainText('105 / 2,000 kcal')
  await expect(impact).toContainText('1.3 / 100 g')
  await expect(impact.getByText('5%', { exact: true })).toBeVisible()
  await expect(sheet.getByRole('region', { name: 'Portion for a target' })).toContainText('goal you set')
})

test('search sources enable only on-device catalogs and Open Food Facts', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openMyJournal(page)
  await page.goto('./#/nutrition')
  await button(page, 'Saved foods').click()
  const sheet = dialog(page)
  await button(sheet, 'Search sources').click()
  await expect(sheet.getByRole('heading', { name: 'On this device' })).toBeVisible()
  await expect(sheet.getByRole('heading', { name: 'Online catalog' })).toBeVisible()
  const usda = sheet.getByRole('switch', { name: /USDA FoodData Central/ })
  await expect(usda).toBeDisabled()
  await expect(sheet.getByText('Cronometer imports')).toBeVisible()
  await expect(sheet.getByRole('switch', { name: /Cronometer imports/ })).toBeDisabled()
  await expect(sheet.getByText('None turn on for a language or region')).toBeVisible()
  const atlas = sheet.getByRole('switch', { name: /Atlas foods/ })
  await expect(atlas).toBeChecked()
  await atlas.click()
  await button(sheet, 'Back to search').click()
  await sheet.getByLabel('Search foods and recipes').fill('oats')
  await expect(sheet.getByText('Rolled oats, dry')).toHaveCount(0)
  await button(sheet, 'Search sources').click()
  await sheet.getByRole('switch', { name: /Atlas foods/ }).click()
  await button(sheet, 'Back to search').click()
  await sheet.getByLabel('Search foods and recipes').fill('oats')
  await expect(sheet.getByText('Rolled oats, dry', { exact: true })).toBeVisible()
})

test('recent and favorite foods re-log in one tap from the meal form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openMyJournal(page)
  await page.goto('./#/nutrition')
  await button(page.locator('.diary'), 'Add to Lunch').click()
  const sheet = dialog(page)
  await sheet.getByLabel('Meal name').fill('Synthetic bowl')
  await sheet.getByLabel('Calories (kcal)', { exact: true }).fill('200')
  await button(sheet, 'Save Meal').click()
  await button(page.locator('.diary'), 'Add to Lunch').click()
  await button(sheet, 'Log Synthetic bowl').click()
  await expect(page.locator('.diary-group[data-slot="lunch"]').getByRole('button', { name: /^Synthetic bowl/ })).toHaveCount(2)
  await button(page.locator('.diary'), 'Add to Lunch').click()
  await button(sheet, 'Favorite Synthetic bowl').click()
  await button(sheet, 'Close').click()
  await button(page.locator('.diary'), 'Add to Lunch').click()
  await sheet.locator('.relog-list', { hasText: 'Favorites' }).getByRole('button', { name: 'Log Synthetic bowl' }).click()
  await expect(page.locator('.diary-group[data-slot="lunch"]').getByRole('button', { name: /^Synthetic bowl/ })).toHaveCount(3)
})

test('1RM chart ranges, peak line and moving average follow logged sets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openMyJournal(page)
  const dates = await page.evaluate(() => {
    const key = offset => {
      const date = new Date()
      date.setDate(date.getDate() + offset)
      return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((value, index) => String(value).padStart(index ? 2 : 4, '0')).join('-')
    }
    return { today: key(0), recent: key(-2), older: key(-120) }
  })
  await page.evaluate(dates => {
    const state = JSON.parse(localStorage.getItem('atlas.os.react.v1'))
    const set = (id, weight) => ({ id, exercise: 'Synthetic press', reps: 1, weight })
    state.personal.workouts = [
      { id: 'old', day: dates.older, name: 'Old', sets: [set('s1', 220)] },
      { id: 'mid', day: dates.recent, name: 'Mid', sets: [set('s2', 170)] },
      { id: 'now', day: dates.today, name: 'Now', sets: [set('s3', 180)] },
    ]
    localStorage.setItem('atlas.os.react.v1', JSON.stringify(state))
  }, dates)
  await page.reload()
  await page.getByRole('tab', { name: 'Progress', exact: true }).click()
  await page.getByRole('button', { name: /Synthetic press/ }).click()
  const sheet = dialog(page)
  await expect(sheet.getByRole('radio', { name: 'All workouts' })).toBeChecked()
  await expect(sheet.getByRole('img')).toContainText('Peak 220 lb')
  for (const range of ['1W', '1M', '3M', '6M', '1Y', 'All']) {
    await expect(button(sheet, range)).toBeVisible()
  }
  await button(sheet, '1W').click()
  await expect(sheet.getByRole('img')).toContainText('Peak 180 lb')
  await expect(sheet.getByText('Avg 1RM')).toBeVisible()
  await expect(sheet.getByRole('slider', { name: 'Chart window' })).toBeVisible()
  await sheet.getByRole('radio', { name: 'This workout' }).check()
  await expect(sheet.getByRole('img')).toContainText('Peak 180 lb')
  await sheet.getByRole('radio', { name: 'All workouts' }).check()
  await button(sheet, 'All').click()
  await expect(sheet.getByRole('img')).toContainText('Peak 220 lb')
})
