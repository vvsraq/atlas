import { expect } from '@playwright/test'
import { navRole, markDone, test } from './fixtures.mjs'
import { readFile } from 'node:fs/promises'

const storageKey = 'atlas.os.react.v1'
const dialog = page => page.getByRole('dialog')
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const nav = (page, name) => page.getByRole('navigation').getByRole(navRole(name), { name, exact: true })
const snapshot = page => page.evaluate(key => localStorage.getItem(key), storageKey)

async function addMeal(page, name, calories) {
  await nav(page, 'Nutrition').click()
  await button(page, 'Meals').click()
  await button(dialog(page), 'Log Meal').click()
  await dialog(page).getByLabel('Meal name').fill(name)
  await dialog(page).getByLabel('Calories (kcal)', { exact: true }).fill(calories)
  await button(dialog(page), 'Save Meal').click()
  await expect(dialog(page)).toBeHidden()
}

async function fillJournal(page) {
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Backup test session')
  await dialog(page).getByLabel('Exercise', { exact: true }).fill('Test row')
  await dialog(page).getByLabel('Reps', { exact: true }).fill('8')
  await dialog(page).getByLabel('Weight (lb)', { exact: true }).fill('60')
  await markDone(dialog(page))
  await button(dialog(page), 'Finish workout').click()
  await expect(page.getByRole('heading', { name: 'Workouts', exact: true })).toBeVisible()
  await addMeal(page, 'Backup test meal', '425')
}

async function openBackup(page) {
  await page.getByRole('link', { name: 'Profile and settings' }).click()
  await button(page, 'Export or restore journal').click()
}

async function exportBackup(page) {
  const downloadEvent = page.waitForEvent('download')
  await button(dialog(page), 'Export backup').click()
  const download = await downloadEvent
  const name = download.suggestedFilename()
  expect(name).toMatch(/^atlas-backup-\d{4}-\d{2}-\d{2}\.json$/)
  return { name, mimeType: 'application/json', buffer: await readFile(await download.path()) }
}

async function importBackup(page, file) {
  const chooser = page.waitForEvent('filechooser')
  await button(dialog(page), 'Import backup').click()
  await (await chooser).setFiles(file)
}

async function expectJournal(page, total = '425', meal = 'Backup test meal') {
  await nav(page, 'Nutrition').click()
  await expect(page.getByText(meal, { exact: true })).toBeVisible()
  await expect(button(page, `Today’s Intake ${total} kcal`)).toBeVisible()
  await nav(page, 'Workouts').click()
  await page.getByRole('button', { name: /^Backup test session/ }).click()
  await expect(dialog(page)).toContainText('Test row')
  await expect(dialog(page)).toContainText('8 reps · 60 lb')
}

test('a real exported backup restores entries and totals into a fresh profile', async ({ page, browser, baseURL }) => {
  await fillJournal(page)
  const original = JSON.parse(await snapshot(page))
  await openBackup(page)
  const file = await exportBackup(page)

  const fresh = await browser.newContext({ baseURL })
  try {
    const restored = await fresh.newPage()
    await restored.goto('./')
    await button(restored, 'Skip setup, start logging').click()
    await expect(restored.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
    const empty = await snapshot(restored)
    expect(JSON.parse(empty).personal).toEqual({ meals: [], workouts: [], days: {}, chats: [] })
    await openBackup(restored)
    await importBackup(restored, file)
    await expect(dialog(restored)).toContainText('My Journal: 1 meal, 1 workout, 1 day')
    await expect(dialog(restored)).toContainText('Workouts in progress in My Journal and Demo are cleared too.')
    expect(await snapshot(restored)).toBe(empty)
    await button(dialog(restored), 'Restore backup').click()
    await expect(dialog(restored)).toBeHidden()

    await restored.reload()
    expect(JSON.parse(await snapshot(restored))).toEqual(original)
    await expectJournal(restored)
  } finally {
    await fresh.close()
  }
})

test('a damaged backup leaves the existing journal untouched after reload', async ({ page }) => {
  await fillJournal(page)
  const original = await snapshot(page)
  await openBackup(page)
  await importBackup(page, { name: 'damaged.json', mimeType: 'application/json', buffer: Buffer.from('{broken') })
  await expect(dialog(page).getByRole('alert')).toHaveText('This backup is damaged or is not readable JSON.')
  await expect(button(dialog(page), 'Restore backup')).toHaveCount(0)
  await page.reload()
  expect(await snapshot(page)).toBe(original)
  await expectJournal(page)
})

test('cancelling a valid restore keeps newer current entries and totals after reload', async ({ page }) => {
  await fillJournal(page)
  await openBackup(page)
  const older = await exportBackup(page)
  await button(dialog(page), 'Close').click()
  await addMeal(page, 'Newer test meal', '100')
  const current = await snapshot(page)
  await openBackup(page)
  await importBackup(page, older)
  await expect(button(dialog(page), 'Restore backup')).toBeVisible()
  await button(dialog(page), 'Cancel').click()
  await expect(button(dialog(page), 'Restore backup')).toHaveCount(0)
  await page.reload()
  expect(await snapshot(page)).toBe(current)
  await expectJournal(page, '525', 'Newer test meal')
})

test('restore reports a quota error clearing drafts and succeeds on retry', async ({ page }) => {
  await fillJournal(page)
  const original = JSON.parse(await snapshot(page))
  await openBackup(page)
  const file = await exportBackup(page)
  await button(dialog(page), 'Close').click()
  await addMeal(page, 'Newer test meal', '100')
  await nav(page, 'Home').click()
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Keep this draft on cleanup failure')
  await button(dialog(page), 'Close').click()

  const sessionKey = 'atlas.os.react.session.v1'
  const readDrafts = () => page.evaluate(key => localStorage.getItem(key), sessionKey)
  const before = await readDrafts()
  expect(before).toContain('Keep this draft on cleanup failure')
  await page.evaluate(key => {
    const setItem = Storage.prototype.setItem
    window.failDraftCleanup = true
    Storage.prototype.setItem = function (itemKey, value) {
      if (window.failDraftCleanup && itemKey === key) {
        const sessions = JSON.parse(value)
        if (sessions.sample === null && sessions.personal === null) {
          throw new DOMException('Mock draft storage quota', 'QuotaExceededError')
        }
      }
      return setItem.call(this, itemKey, value)
    }
  }, sessionKey)

  await openBackup(page)
  await importBackup(page, file)
  await button(dialog(page), 'Restore backup').click()
  await expect(dialog(page).getByRole('alert')).toContainText('The journal was restored. Atlas.OS could not clear workouts in progress.')
  await expect(page.getByText('Backup restored', { exact: true })).toHaveCount(0)
  expect(JSON.parse(await snapshot(page))).toEqual(original)
  expect(await readDrafts()).toBe(before)

  await page.evaluate(() => { window.failDraftCleanup = false })
  await button(dialog(page), 'Restore backup').click()
  await expect(dialog(page)).toBeHidden()
  await expect(page.getByRole('status')).toHaveText('Backup restored')
  expect(JSON.parse(await readDrafts())).toEqual({ sample: null, personal: null })
  expect(JSON.parse(await snapshot(page))).toEqual(original)
})
