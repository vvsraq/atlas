import { expect, test } from '@playwright/test'
import { navRole } from './fixtures.mjs'


// 2.0 release check (GPT review): a synthetic 1.6 profile with a workout in progress upgrades,
// resumes and finishes exactly once, then an older backup restores into a fresh profile.
const journalKey = 'atlas.os.react.v1'
const sessionKey = 'atlas.os.react.session.v1'
const settingsKey = 'atlas.os.interface.v1'
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const dialog = page => page.getByRole('dialog')
const tab = (page, name) => page.getByRole('navigation', { name: 'Main navigation' }).getByRole(navRole(name), { name, exact: true })
const readJson = (page, key) => page.evaluate(name => JSON.parse(localStorage.getItem(name) ?? 'null'), key)
const now = new Date('2026-01-07T15:00:00Z')

const emptyJournal = () => ({ meals: [], workouts: [], days: {}, chats: [] })
function legacyState() {
  return {
    demo: false,
    sample: emptyJournal(),
    personal: {
      ...emptyJournal(),
      workouts: [{ id: 'prior', day: '2026-01-05', name: 'Synthetic prior session',
        sets: [{ id: 'prior-1', exercise: 'Bench press', reps: 8, weight: 135 }] }],
      meals: [{ id: 'meal-1', day: '2026-01-05', name: 'Synthetic lunch', calories: 610 }],
    },
    profile: { name: '', handle: '', bio: '' },
    goals: { steps: 0, calories: 0, protein: 0, carbs: 0, fat: 0, sleep: 0, water: 0 },
    reminders: false,
    preference: '',
  }
}
// A 1.6 draft: no Done flags, one complete row and one row still missing its weight.
const legacyDraft = {
  id: 'draft-16', day: '2026-01-07', name: 'Synthetic upgrade session',
  sets: [
    { id: 'd-1', exercise: 'Squat', reps: 5, weight: 185 },
    { id: 'd-2', exercise: 'Squat', reps: 5, weight: null },
  ],
}

test('a 1.6 journal with a workout in progress upgrades, resumes and finishes exactly once', async ({ page }) => {
  await page.clock.setFixedTime(now)
  await page.addInitScript(({ journalKey, sessionKey, state, draft }) => {
    if (localStorage.getItem(journalKey)) return
    localStorage.setItem(journalKey, JSON.stringify(state))
    localStorage.setItem(sessionKey, JSON.stringify({ sample: null, personal: draft }))
  }, { journalKey, sessionKey, state: legacyState(), draft: legacyDraft })
  await page.goto('./')

  // Existing users open their journal directly: no onboarding, Resume comes first.
  await expect(button(page, 'Skip setup, start logging')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
  await expect(button(page, 'Resume workout')).toBeVisible()
  await expect(button(page, 'Start workout')).toHaveCount(0)
  await expect(page.getByText('1 set logged')).toBeVisible()
  expect(await readJson(page, settingsKey)).toBeNull()

  await button(page, 'Resume workout').click()
  const editor = dialog(page)
  await expect(editor.getByLabel('Workout name')).toHaveValue('Synthetic upgrade session')
  await expect(editor.getByRole('button', { name: 'Set 1 done' })).toBeDisabled()
  const second = editor.getByRole('group', { name: 'Set 2', exact: true })
  await expect(second.getByLabel('Weight (lb)', { exact: true })).toHaveValue('')
  await second.getByLabel('Weight (lb)', { exact: true }).fill('185')
  await second.getByRole('button', { name: 'Mark set 2 done' }).click()
  await expect(second.getByRole('status')).toHaveText('Set saved')

  // Double tap Finish: the journal ID is the receipt, so history gets one entry.
  const finish = button(editor, 'Finish workout')
  await finish.dblclick()
  await expect(editor).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Workouts', exact: true })).toBeVisible()
  const history = async () => (await readJson(page, journalKey)).personal.workouts
  expect((await history()).filter(item => item.id === 'draft-16')).toHaveLength(1)
  expect(await history()).toHaveLength(2)
  expect((await history()).find(item => item.id === 'draft-16').sets).toEqual([
    { id: 'd-1', exercise: 'Squat', reps: 5, weight: 185 },
    { id: 'd-2', exercise: 'Squat', reps: 5, weight: 185 },
  ])
  expect((await readJson(page, sessionKey)).personal).toBeNull()
  await expect(page.getByRole('button', { name: /^Synthetic upgrade session/ })).toHaveCount(1)

  await page.reload()
  expect(await history()).toHaveLength(2)
  await tab(page, 'Workouts').click()
  await expect(page.getByRole('button', { name: /^Synthetic upgrade session/ })).toHaveCount(1)
  await tab(page, 'Home').click()
  await expect(button(page, 'Start workout')).toBeVisible()
  await expect(button(page, 'Resume workout')).toHaveCount(0)
})

test('an older backup restores into a fresh profile with its entries and totals', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL })
  try {
    const page = await context.newPage()
    await page.clock.setFixedTime(now)
    await page.goto('./')
    await button(page, 'Skip setup, start logging').click()
    await page.getByRole('link', { name: 'Profile and settings' }).click()
    await button(page, 'Export or restore journal').click()
    const chooser = page.waitForEvent('filechooser')
    await button(dialog(page), 'Import backup').click()
    const backup = JSON.stringify({ format: 'atlas-os-backup', version: 1, state: legacyState() })
    await (await chooser).setFiles({ name: 'atlas-backup-2026-01-05.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
    await button(dialog(page), 'Restore backup').click()
    await expect(page.getByRole('status')).toContainText('Backup restored')

    const restored = await readJson(page, journalKey)
    expect(restored.personal).toEqual(legacyState().personal)
    await page.reload()
    await tab(page, 'Workouts').click()
    await page.getByRole('button', { name: /^Synthetic prior session/ }).click()
    await expect(dialog(page)).toContainText('8 reps · 135 lb')
    await button(dialog(page), 'Close').click()
    await page.goto('./#/nutrition')
    await page.getByLabel('Week', { exact: true }).getByRole('button', { name: 'Mon 5', exact: true }).click()
    await expect(page.getByRole('button', { name: /Today’s Intake 610/ })).toBeVisible()
  } finally {
    await context.close()
  }
})

test('finishing with an open set asks first and can leave it out', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Skip setup, start logging').click()
  await button(page, 'Start workout').click()
  const editor = dialog(page)
  await editor.getByLabel('Workout name').fill('Synthetic partial')
  const first = editor.getByRole('group', { name: 'Set 1', exact: true })
  await first.getByLabel('Exercise', { exact: true }).fill('Deadlift')
  await first.getByLabel('Weight (lb)', { exact: true }).fill('0')
  await first.getByLabel('Reps', { exact: true }).fill('3')
  await first.getByRole('button', { name: 'Mark set 1 done' }).click()
  await button(editor, 'Add set').click()
  const second = editor.getByRole('group', { name: 'Set 2', exact: true })
  await second.getByLabel('Exercise', { exact: true }).fill('Deadlift')
  await second.getByLabel('Reps', { exact: true }).fill('3')
  await button(editor, 'Finish workout').click()
  await expect(editor.getByRole('heading', { name: 'Finish without open sets?' })).toBeVisible()
  await expect(editor).toContainText('Set 2 · Deadlift')
  await button(editor, 'Keep editing').click()
  await expect(second.getByLabel('Reps', { exact: true })).toHaveValue('3')
  await button(editor, 'Finish workout').click()
  await button(editor, 'Finish without them').click()
  await expect(editor).toBeHidden()
  const saved = (await readJson(page, journalKey)).personal.workouts
  expect(saved).toHaveLength(1)
  // An explicit 0 weight is valid; the open row is not saved.
  expect(saved[0].sets.map(set => [set.exercise, set.reps, set.weight])).toEqual([['Deadlift', 3, 0]])
})

test('Learn, Joint Action Coverage and Training are reachable from the five tabs', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Skip setup, start logging').click()
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('tab')).toHaveCount(5)
  await tab(page, 'Nutrition').click()
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Nutrition Learn', exact: true })).toBeVisible()
  await tab(page, 'Home').click()
  await tab(page, 'Progress').click()
  await expect(page.getByRole('region', { name: 'Joint Action Coverage', exact: true })).toBeVisible()
  await tab(page, 'Workouts').click()
  await page.getByRole('link', { name: /^Training/ }).click()
  await expect(page.getByRole('heading', { name: 'Training', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Profile and settings' }).click()
  await expect(page.getByText(/Nutrition → Learn/)).toBeVisible()
})

test('week strip and Coverage share the Sunday–Saturday range', async ({ page }) => {
  await page.clock.setFixedTime(now)
  await page.goto('./')
  await button(page, 'Skip setup, start logging').click()
  const strip = page.getByLabel('Week', { exact: true })
  await expect(strip.getByRole('button').first()).toHaveAccessibleName(/^Sun 4$/)
  await expect(strip.getByRole('button').last()).toHaveAccessibleName(/^Sat 10$/)
  await page.goto('./#/progress')
  await expect(page.getByRole('region', { name: 'Joint Action Coverage' })).toContainText('Sun, Jan 4 – Sat, Jan 10')
})

test('the Back quick filter shows only back exercises and Add to workout joins the open session', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Skip setup, start logging').click()
  await tab(page, 'Workouts').click()
  await page.getByRole('link', { name: 'Exercise Library', exact: true }).click()
  await expect(page.getByLabel('Muscle', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Equipment', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Joint action', { exact: true })).toBeVisible()
  await button(page.getByRole('group', { name: 'Quick filters' }), 'Back').click()
  const results = page.getByRole('region', { name: 'Exercise results' })
  await expect(results.getByRole('link', { name: /^Lat pulldown/ })).toBeVisible()
  await expect(results.getByRole('link', { name: /^Bench press/ })).toHaveCount(0)
  await expect(results.getByRole('link', { name: /^Back squat|^Squat/ })).toHaveCount(0)

  await tab(page, 'Home').click()
  await button(page, 'Start workout').click()
  await dialog(page).getByLabel('Workout name').fill('Synthetic open session')
  await button(dialog(page), 'Close').click()
  await page.goto('./#/library/Lat%20pulldown')
  await button(page, 'Add to workout').click()
  // An open session exists, so the exercise is added without asking.
  await expect(dialog(page).getByRole('heading', { name: 'Resume workout' })).toBeVisible()
  await expect(dialog(page).getByLabel('Workout name')).toHaveValue('Synthetic open session')
  await expect(dialog(page).getByLabel('Exercise', { exact: true }).last()).toHaveValue('Lat pulldown')
})
