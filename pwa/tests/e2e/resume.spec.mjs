import { expect } from '@playwright/test'
import { navRole, finishSetupForLegacyTests, markDone, test } from './fixtures.mjs'

const journalKey = 'atlas.os.react.v1'
const sessionKey = 'atlas.os.react.session.v1'
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const dialog = page => page.getByRole('dialog')
const fieldset = (page, index) => dialog(page).locator('fieldset').nth(index)

async function openMyJournal(page) {
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
}

async function fillSet(page, index, exercise, reps, weight) {
  const set = fieldset(page, index)
  await set.getByLabel('Exercise', { exact: true }).fill(exercise)
  await set.getByLabel('Reps', { exact: true }).fill(reps)
  await set.getByLabel('Weight (lb)', { exact: true }).fill(weight)
}

async function readJson(page, key) {
  const raw = await page.evaluate(storageKey => localStorage.getItem(storageKey), key)
  return raw ? JSON.parse(raw) : null
}

test('a workout in progress resumes after Atlas is closed and finishes once', async ({ page, context }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  const editor = dialog(page)
  await editor.getByLabel('Workout name').fill('Resume test session')
  await fillSet(page, 0, 'Test press', '10', '40')
  await button(editor, 'Add set').click()
  await fillSet(page, 1, 'Test row', '8', '60')

  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.map(set => set.exercise)).toEqual(['Test press', 'Test row'])
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])

  await page.reload()
  await button(page, 'Resume workout').click()
  await expect(dialog(page).getByRole('heading', { name: 'Resume workout' })).toBeVisible()
  await expect(fieldset(page, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Test press')
  await expect(fieldset(page, 0).getByLabel('Reps', { exact: true })).toHaveValue('10')
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('40')
  await expect(fieldset(page, 1).getByLabel('Exercise', { exact: true })).toHaveValue('Test row')
  await expect(fieldset(page, 1).getByLabel('Reps', { exact: true })).toHaveValue('8')
  await expect(fieldset(page, 1).getByLabel('Weight (lb)', { exact: true })).toHaveValue('60')
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('./')
  await button(reopened, 'Resume workout').click()
  await expect(dialog(reopened).getByRole('heading', { name: 'Resume workout' })).toBeVisible()
  await expect(fieldset(reopened, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Test press')
  await expect(fieldset(reopened, 1).getByLabel('Exercise', { exact: true })).toHaveValue('Test row')
  await button(dialog(reopened), 'Add set').click()
  await fillSet(reopened, 2, 'Test squat', '5', '100')
  await markDone(dialog(reopened))
  await button(dialog(reopened), 'Finish workout').click()
  await expect(dialog(reopened)).toBeHidden()

  const history = reopened.getByRole('button', { name: /^Resume test session/ })
  await expect(history).toHaveCount(1)
  await history.click()
  const saved = dialog(reopened)
  await expect(saved.getByText('Test press', { exact: true })).toHaveCount(1)
  await expect(saved.getByText('10 reps · 40 lb', { exact: true })).toHaveCount(1)
  await expect(saved.getByText('Test row', { exact: true })).toHaveCount(1)
  await expect(saved.getByText('8 reps · 60 lb', { exact: true })).toHaveCount(1)
  await expect(saved.getByText('Test squat', { exact: true })).toHaveCount(1)
  await expect(saved.getByText('5 reps · 100 lb', { exact: true })).toHaveCount(1)

  const finished = await readJson(reopened, journalKey)
  const workouts = finished.personal.workouts.filter(workout => workout.name === 'Resume test session')
  expect(workouts).toHaveLength(1)
  expect(workouts[0].sets.map(set => [set.exercise, set.reps, set.weight])).toEqual([
    ['Test press', 10, 40],
    ['Test row', 8, 60],
    ['Test squat', 5, 100],
  ])
  expect((await readJson(reopened, sessionKey))?.personal).toBeNull()
  expect(finished.sample.workouts).toEqual([])

  await reopened.reload()
  await expect(dialog(reopened)).toHaveCount(0)
  await expect(reopened.getByRole('button', { name: /^Resume test session/ })).toHaveCount(1)
  await expect(button(reopened, 'Start workout')).toBeVisible()
})

test('demo and personal in-progress workouts stay separate', async ({ page }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Personal session')
  await fillSet(page, 0, 'Personal press', '5', '25')
  await button(dialog(page), 'Close').click()
  await expect(button(page, 'Resume workout')).toBeVisible()

  await button(page, 'My Journal · On this device').click()
  await button(dialog(page), 'Open Demo').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Start workout').click()
  await expect(dialog(page).getByRole('heading', { name: 'Start workout' })).toBeVisible()
  await expect(dialog(page).getByLabel('Workout name')).toHaveValue('Torso')
  await expect(dialog(page).getByLabel('Exercise', { exact: true })).toHaveValue('Lat pulldown')
  await button(dialog(page), 'Close').click()

  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Resume workout').click()
  await expect(dialog(page).getByLabel('Workout name')).toHaveValue('Personal session')
  await expect(fieldset(page, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Personal press')
  await expect(fieldset(page, 0).getByLabel('Reps', { exact: true })).toHaveValue('5')
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('25')
  const sessions = await readJson(page, sessionKey)
  expect(sessions.personal.name).toBe('Personal session')
  expect(sessions.sample.name).toBe('Torso')
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])
})

test('a stale tab does not overwrite newer edits from another tab', async ({ page, context }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Shared session')
  await fillSet(page, 0, 'Test row', '8', '60')

  const other = await context.newPage()
  await other.goto('./')
  await button(other, 'Resume workout').click()
  await expect(dialog(other).getByRole('heading', { name: 'Resume workout' })).toBeVisible()
  await expect(fieldset(other, 0).getByLabel('Reps', { exact: true })).toHaveValue('8')
  await expect(fieldset(other, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('60')

  await fieldset(page, 0).getByLabel('Reps', { exact: true }).fill('9')
  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.[0]?.reps).toBe(9)
  await fieldset(other, 0).getByLabel('Weight (lb)', { exact: true }).fill('75')
  await expect.poll(async () => {
    const set = (await readJson(other, sessionKey))?.personal?.sets?.[0]
    return [set?.reps, set?.weight]
  }).toEqual([9, 75])

  await other.reload()
  await button(other, 'Resume workout').click()
  await expect(fieldset(other, 0).getByLabel('Reps', { exact: true })).toHaveValue('9')
  await expect(fieldset(other, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('75')
  await expect(fieldset(other, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Test row')
})

test('a cleared weight stays blank after reload and an entered 0 can be saved', async ({ page }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Blank weight session')
  await fillSet(page, 0, 'Test press', '10', '40')
  await fieldset(page, 0).getByLabel('Weight (lb)', { exact: true }).fill('')
  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.[0]?.weight).toBeNull()

  await page.reload()
  await button(page, 'Resume workout').click()
  await expect(dialog(page).getByRole('heading', { name: 'Resume workout' })).toBeVisible()
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('')
  await markDone(dialog(page))
  await button(dialog(page), 'Finish workout').click()
  await expect(dialog(page)).toBeVisible()
  await expect(dialog(page).getByRole('alert')).toHaveText('Tap Done on at least one set before finishing.')
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])

  await fieldset(page, 0).getByLabel('Weight (lb)', { exact: true }).fill('0')
  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.[0]?.weight).toBe(0)
  await page.reload()
  await button(page, 'Resume workout').click()
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('0')
  await markDone(dialog(page))
  await button(dialog(page), 'Finish workout').click()
  await expect(dialog(page)).toBeHidden()
  await page.getByRole('button', { name: /^Blank weight session/ }).click()
  await expect(dialog(page).getByText('10 reps · 0 lb', { exact: true })).toHaveCount(1)
  const workouts = (await readJson(page, journalKey)).personal.workouts
  expect(workouts).toHaveLength(1)
  expect(workouts[0].sets.map(set => [set.exercise, set.reps, set.weight])).toEqual([['Test press', 10, 0]])
})

test('discarding an in-progress workout leaves history empty after reload', async ({ page }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Discarded session')
  await fillSet(page, 0, 'Test press', '10', '40')
  await button(dialog(page), 'Discard Workout').click()
  await button(dialog(page), 'Discard').click()
  await expect(dialog(page)).toBeHidden()
  await expect(button(page, 'Start workout')).toBeVisible()

  await page.reload()
  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'Start workout')).toBeVisible()
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])
  expect((await readJson(page, sessionKey))?.personal ?? null).toBeNull()
})

test('default dates refresh on foreground and on start while a resumed draft keeps its date', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, timezoneId: 'America/New_York' })
  try {
    await finishSetupForLegacyTests(context)
    const tab = await context.newPage()
    await tab.clock.setFixedTime(new Date('2026-03-08T04:59:00Z'))
    await openMyJournal(tab)
    const nav = name => tab.getByRole('navigation').getByRole(navRole(name), { name, exact: true })
    const coverage = tab.getByRole('region', { name: 'Joint Action Coverage' })
    await nav('Progress').click()
    await expect(coverage).toContainText('Sun, Mar 1 – Sat, Mar 7')

    await tab.clock.setFixedTime(new Date('2026-03-08T05:01:00Z'))
    await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(coverage).toContainText('Sun, Mar 8 – Sat, Mar 14')

    await nav('Home').click()
    await tab.clock.setFixedTime(new Date('2026-03-15T04:01:00Z'))
    await button(tab, 'Start workout').click()
    await expect(dialog(tab)).toContainText('Sun, Mar 15')
    expect((await readJson(tab, sessionKey)).personal.day).toBe('2026-03-15')
    await button(dialog(tab), 'Close').click()

    await tab.clock.setFixedTime(new Date('2026-03-16T04:01:00Z'))
    await tab.evaluate(() => window.dispatchEvent(new Event('pageshow')))
    await expect(tab.locator('main')).toContainText('Mon, Mar 16')
    await button(tab, 'Resume workout').click()
    await expect(dialog(tab)).toContainText('Sun, Mar 15')
    expect((await readJson(tab, sessionKey)).personal.day).toBe('2026-03-15')
  } finally {
    await context.close()
  }
})

test('an explicitly picked date still applies after midnight and foregrounding', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, timezoneId: 'America/New_York' })
  try {
    await finishSetupForLegacyTests(context)
    const page = await context.newPage()
    await page.clock.setFixedTime(new Date('2026-03-08T04:59:00Z'))
    await openMyJournal(page)
    await button(page, 'Sat 7').click()
    await page.clock.setFixedTime(new Date('2026-03-08T05:01:00Z'))
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(page.locator('main')).toContainText('Sat, Mar 7')
    await button(page, 'Start workout').click()
    await expect(dialog(page)).toContainText('Sat, Mar 7')
    expect((await readJson(page, sessionKey)).personal.day).toBe('2026-03-07')
  } finally {
    await context.close()
  }
})

test('Save refuses an incomplete merged draft even if the other tab edits while history is locked', async ({ page, context }) => {
  await openMyJournal(page)
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Shared validation session')
  await fillSet(page, 0, 'Squat', '8', '60')

  const other = await context.newPage()
  await other.addInitScript(key => window.addEventListener('storage', event => {
    if (event.key === key) event.stopImmediatePropagation()
  }, true), sessionKey)
  await other.goto('./')
  await button(other, 'Resume workout').click()
  await expect(dialog(other).locator('fieldset')).toHaveCount(1)

  await page.evaluate(key => new Promise(acquired => {
    void navigator.locks.request(key, () => new Promise(release => {
      window.releaseJournalLock = release
      acquired()
    }))
  }), journalKey)
  await markDone(dialog(other))
  await button(dialog(other), 'Finish workout').click()
  await expect.poll(() => page.evaluate(async key => (
    (await navigator.locks.query()).pending.some(lock => lock.name === key)
  ), journalKey)).toBe(true)

  await button(dialog(page), 'Add set').click()
  await fieldset(page, 1).getByLabel('Exercise', { exact: true }).fill('Bicep curl')
  await page.evaluate(() => window.releaseJournalLock())

  // Set 2 was added in the other tab and is not Done, so Finish asks instead of saving it.
  await expect(dialog(other).getByRole('heading', { name: 'Finish without open sets?' })).toBeVisible()
  await expect(dialog(other)).toContainText('Set 2 · Bicep curl')
  expect((await readJson(other, journalKey)).personal.workouts).toEqual([])
  await button(dialog(other), 'Keep editing').click()
  await expect(fieldset(other, 1).getByLabel('Exercise', { exact: true })).toHaveValue('Bicep curl')
  expect((await readJson(other, journalKey)).personal.workouts).toEqual([])
  expect((await readJson(other, sessionKey)).personal.sets).toHaveLength(2)

  await fieldset(other, 1).getByLabel('Reps', { exact: true }).fill('10')
  await fieldset(other, 1).getByLabel('Weight (lb)', { exact: true }).fill('0')
  await markDone(dialog(other))
  await button(dialog(other), 'Finish workout').click()
  await expect(dialog(other)).toBeHidden()
  const saved = (await readJson(other, journalKey)).personal.workouts
  expect(saved).toHaveLength(1)
  expect(saved[0].sets.map(({ exercise, reps, weight }) => [exercise, reps, weight])).toEqual([
    ['Squat', 8, 60], ['Bicep curl', 10, 0],
  ])
  expect((await readJson(other, sessionKey)).personal).toBeNull()
})
