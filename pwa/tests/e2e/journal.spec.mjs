import { expect } from '@playwright/test'
import { navRole, markDone, test } from './fixtures.mjs'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const heading = (scope, name) => scope.getByRole('heading', { name, exact: true })
const nav = (page, name) => page.getByRole('navigation').getByRole(navRole(name), { name, exact: true })
const dialog = (page) => page.getByRole('dialog')
const testMeal = 'Test oat bowl'
const mealRow = (page) => page.getByRole('button', { name: /^Test oat bowl/ })

async function openMyJournal(page) {
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
}

async function saveTestMeal(page) {
  await nav(page, 'Nutrition').click()
  await button(page, 'Meals').click()
  await button(dialog(page), 'Log Meal').click()
  await dialog(page).getByLabel('Meal name').fill(testMeal)
  await dialog(page).getByLabel('Calories (kcal)', { exact: true }).fill('425')
  await button(dialog(page), 'Save Meal').click()
  await expect(mealRow(page)).toBeVisible()
}

test('a personal meal and its total survive reload and reopening', async ({ page, context }) => {
  await openMyJournal(page)
  await saveTestMeal(page)

  await page.reload()
  await expect(mealRow(page)).toHaveCount(1)
  await expect(button(page, 'Today’s Intake 425 kcal')).toBeVisible()
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('./#/nutrition')
  await expect(heading(reopened, 'Nutrition')).toBeVisible()
  await expect(mealRow(reopened)).toHaveCount(1)
  await expect(button(reopened, 'Today’s Intake 425 kcal')).toBeVisible()
  await expect(button(reopened, 'My Journal · On this device')).toBeVisible()
})

test('a saved workout and its set survive reopening', async ({ page, context }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  const editor = dialog(page)
  await editor.getByLabel('Workout name').fill('Test session')
  await editor.getByLabel('Exercise', { exact: true }).fill('Test row')
  await editor.getByLabel('Reps', { exact: true }).fill('8')
  await editor.getByLabel('Weight (lb)', { exact: true }).fill('60')
  await markDone(editor)
  await button(editor, 'Finish workout').click()
  await expect(page.getByRole('button', { name: /^Test session/ })).toBeVisible()
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('./#/workouts')
  await reopened.getByRole('button', { name: /^Test session/ }).click()
  await expect(dialog(reopened)).toContainText('Test row')
  await expect(dialog(reopened)).toContainText('8 reps · 60 lb')
})

test('Nutrition opens directly and reloads offline with the saved meal', async ({ browserName, page, context }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit on Linux cannot reload through the service worker while offline; Chromium covers offline.')
  await openMyJournal(page)
  await saveTestMeal(page)
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))

  await context.setOffline(true)
  await page.close()
  const offline = await context.newPage()
  const response = await offline.goto('./#/nutrition')

  expect(response?.fromServiceWorker()).toBe(true)
  await expect(heading(offline, 'Nutrition')).toBeVisible()
  await expect(mealRow(offline)).toBeVisible()
  expect((await offline.reload())?.fromServiceWorker()).toBe(true)
  await expect(mealRow(offline)).toBeVisible()
})
