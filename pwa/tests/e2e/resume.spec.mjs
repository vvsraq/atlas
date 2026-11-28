import { expect, test } from '@playwright/test'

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
  await button(page, 'Start Workout').click()
  const editor = dialog(page)
  await editor.getByLabel('Workout name').fill('Resume test session')
  await fillSet(page, 0, 'Test press', '10', '40')
  await button(editor, 'Add Set').click()
  await fillSet(page, 1, 'Test row', '8', '60')

  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.map(set => set.exercise)).toEqual(['Test press', 'Test row'])
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])

  await page.reload()
  await expect(dialog(page).getByRole('heading', { name: 'Resume Workout' })).toBeVisible()
  await expect(fieldset(page, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Test press')
  await expect(fieldset(page, 0).getByLabel('Reps', { exact: true })).toHaveValue('10')
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('40')
  await expect(fieldset(page, 1).getByLabel('Exercise', { exact: true })).toHaveValue('Test row')
  await expect(fieldset(page, 1).getByLabel('Reps', { exact: true })).toHaveValue('8')
  await expect(fieldset(page, 1).getByLabel('Weight (lb)', { exact: true })).toHaveValue('60')
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('./')
  await expect(dialog(reopened).getByRole('heading', { name: 'Resume Workout' })).toBeVisible()
  await expect(fieldset(reopened, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Test press')
  await expect(fieldset(reopened, 1).getByLabel('Exercise', { exact: true })).toHaveValue('Test row')
  await button(dialog(reopened), 'Add Set').click()
  await fillSet(reopened, 2, 'Test squat', '5', '100')
  await button(dialog(reopened), 'Save Workout').click()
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
  await expect(button(reopened, 'Start Workout')).toBeVisible()
})

test('demo and personal in-progress workouts stay separate', async ({ page }) => {
  await openMyJournal(page)
  await button(page, 'Start Workout').click()
  await dialog(page).getByLabel('Workout name').fill('Personal session')
  await fillSet(page, 0, 'Personal press', '5', '25')
  await button(dialog(page), 'Close').click()
  await expect(button(page, 'Resume Workout')).toBeVisible()

  await button(page, 'My Journal · On this device').click()
  await button(dialog(page), 'Open Demo').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Start Workout').click()
  await expect(dialog(page).getByRole('heading', { name: 'Start Workout' })).toBeVisible()
  await expect(dialog(page).getByLabel('Workout name')).toHaveValue('Torso')
  await expect(dialog(page).getByLabel('Exercise', { exact: true })).toHaveValue('Lat pulldown')
  await button(dialog(page), 'Close').click()

  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Resume Workout').click()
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
  await button(page, 'Start Workout').click()
  await dialog(page).getByLabel('Workout name').fill('Shared session')
  await fillSet(page, 0, 'Test row', '8', '60')

  const other = await context.newPage()
  await other.goto('./')
  await expect(dialog(other).getByRole('heading', { name: 'Resume Workout' })).toBeVisible()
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
  await expect(fieldset(other, 0).getByLabel('Reps', { exact: true })).toHaveValue('9')
  await expect(fieldset(other, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('75')
  await expect(fieldset(other, 0).getByLabel('Exercise', { exact: true })).toHaveValue('Test row')
})

test('a cleared weight stays blank after reload and an entered 0 can be saved', async ({ page }) => {
  await openMyJournal(page)
  await button(page, 'Start Workout').click()
  await dialog(page).getByLabel('Workout name').fill('Blank weight session')
  await fillSet(page, 0, 'Test press', '10', '40')
  await fieldset(page, 0).getByLabel('Weight (lb)', { exact: true }).fill('')
  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.[0]?.weight).toBeNull()

  await page.reload()
  await expect(dialog(page).getByRole('heading', { name: 'Resume Workout' })).toBeVisible()
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('')
  await button(dialog(page), 'Save Workout').click()
  await expect(dialog(page)).toBeVisible()
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])

  await fieldset(page, 0).getByLabel('Weight (lb)', { exact: true }).fill('0')
  await expect.poll(async () => (await readJson(page, sessionKey))?.personal?.sets?.[0]?.weight).toBe(0)
  await page.reload()
  await expect(fieldset(page, 0).getByLabel('Weight (lb)', { exact: true })).toHaveValue('0')
  await button(dialog(page), 'Save Workout').click()
  await expect(dialog(page)).toBeHidden()
  await page.getByRole('button', { name: /^Blank weight session/ }).click()
  await expect(dialog(page).getByText('10 reps · 0 lb', { exact: true })).toHaveCount(1)
  const workouts = (await readJson(page, journalKey)).personal.workouts
  expect(workouts).toHaveLength(1)
  expect(workouts[0].sets.map(set => [set.exercise, set.reps, set.weight])).toEqual([['Test press', 10, 0]])
})

test('discarding an in-progress workout leaves history empty after reload', async ({ page }) => {
  await openMyJournal(page)
  await button(page, 'Start Workout').click()
  await dialog(page).getByLabel('Workout name').fill('Discarded session')
  await fillSet(page, 0, 'Test press', '10', '40')
  await button(dialog(page), 'Discard Workout').click()
  await button(dialog(page), 'Discard').click()
  await expect(dialog(page)).toBeHidden()
  await expect(button(page, 'Start Workout')).toBeVisible()

  await page.reload()
  await expect(dialog(page)).toHaveCount(0)
  await expect(button(page, 'Start Workout')).toBeVisible()
  expect((await readJson(page, journalKey)).personal.workouts).toEqual([])
  expect((await readJson(page, sessionKey))?.personal ?? null).toBeNull()
})
