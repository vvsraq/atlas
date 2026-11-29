import { expect } from '@playwright/test'
import { navRole, markDone, test } from './fixtures.mjs'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const nav = (page, name) => page.getByRole('navigation').getByRole(navRole(name), { name, exact: true })
const dialog = page => page.getByRole('dialog')

test('finished workout coverage lists its sets and updates after editing and removing a set', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-07T15:00:00Z'))
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Start workout').click()

  const editor = dialog(page)
  await editor.getByLabel('Workout name').fill('Coverage test workout')
  const exercises = editor.getByLabel('Exercise', { exact: true })
  const reps = editor.getByLabel('Reps', { exact: true })
  const weights = editor.getByLabel('Weight (lb)', { exact: true })
  const suggestions = editor.getByRole('group', { name: 'Exercise suggestions' })
  await exercises.first().fill('Squat')
  await expect(suggestions.getByRole('button', { name: 'Squat Barbell', exact: true })).toBeVisible()
  await reps.first().fill('8')
  await weights.first().fill('65')
  await button(editor, 'Add set').click()
  await exercises.nth(1).fill('Romanian deadlift')
  await expect(suggestions.getByRole('button', { name: 'Romanian deadlift Barbell', exact: true })).toBeVisible()
  await reps.nth(1).fill('10')
  await weights.nth(1).fill('45')
  await button(editor, 'Close').click()

  const coverage = page.getByRole('region', { name: 'Joint Action Coverage', exact: true })
  await nav(page, 'Progress').click()
  await expect(coverage).toContainText('Sun, Jan 4 – Sat, Jan 10')
  await expect(coverage).toContainText('The library tracks typical lifting actions.')
  await expect(coverage).toContainText('No tagged sets in finished workouts this week.')
  await nav(page, 'Workouts').click()
  await button(page, 'Resume workout').click()
  await markDone(dialog(page))
  await button(dialog(page), 'Finish workout').click()
  await expect(dialog(page)).toBeHidden()

  await nav(page, 'Progress').click()
  await expect(button(coverage, 'Hip extension 2 sets')).toBeVisible()
  await expect(button(coverage, 'Knee extension 1 set')).toBeVisible()
  await button(coverage, 'Hip extension 2 sets').click()
  await expect(dialog(page)).toContainText('Coverage test workout')
  const squat = dialog(page).locator('.row').filter({ hasText: 'Squat' })
  const deadlift = dialog(page).locator('.row').filter({ hasText: 'Romanian deadlift' })
  await expect(squat).toContainText('8 reps · 65 lb')
  await expect(deadlift).toContainText('10 reps · 45 lb')
  await button(dialog(page), 'Close').click()

  const workout = page.getByRole('button', { name: /^Coverage test workout/ })
  await nav(page, 'Workouts').click()
  await workout.click()
  await button(dialog(page), 'Edit Workout').click()
  await dialog(page).getByLabel('Exercise', { exact: true }).nth(1).fill('Bicep curl')
  await button(dialog(page), 'Save workout changes').click()
  await expect(dialog(page)).toBeHidden()
  await nav(page, 'Progress').click()
  await expect(button(coverage, 'Hip extension 1 set')).toBeVisible()
  await expect(button(coverage, 'Elbow flexion 1 set')).toBeVisible()

  await nav(page, 'Workouts').click()
  await workout.click()
  await button(dialog(page), 'Edit Workout').click()
  await button(dialog(page), 'Remove set 2').click()
  await button(dialog(page), 'Save workout changes').click()
  await expect(dialog(page)).toBeHidden()
  await nav(page, 'Progress').click()
  await page.reload()
  await expect(button(coverage, 'Hip extension 1 set')).toBeVisible()
  await expect(button(coverage, 'Knee extension 1 set')).toBeVisible()
  await expect(coverage.getByRole('button', { name: /Elbow flexion/ })).toHaveCount(0)
})

test('older workouts with unknown exercise names stay in history', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-07T15:00:00Z'))
  await page.addInitScript(workout => {
    const state = {
      demo: false,
      sample: { meals: [], workouts: [], days: {}, chats: [] },
      personal: { meals: [], workouts: [workout], days: {}, chats: [] },
    }
    localStorage.setItem('atlas.os.react.v1', JSON.stringify(state))
  }, {
    id: 'legacy-workout', day: '2026-01-05', name: 'Older test workout',
    sets: [{ id: 'previous-set', exercise: 'Custom test exercise', reps: 8, weight: 25 }],
  })
  await page.goto('./#/progress')
  const coverage = page.getByRole('region', { name: 'Joint Action Coverage', exact: true })
  await expect(coverage).toContainText('1 set without a library match.')
  await expect(coverage.getByRole('button')).toHaveCount(0)
  await nav(page, 'Workouts').click()
  await page.getByRole('button', { name: /^Older test workout/ }).click()
  await expect(dialog(page)).toContainText('Custom test exercise')
})

test('a saved workout edit in another tab preserves a removed set and its updated coverage', async ({ page, context }) => {
  const now = new Date('2026-01-07T15:00:00Z')
  await page.clock.setFixedTime(now)
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
  await button(page, 'Start workout').click()

  const editor = dialog(page)
  await editor.getByLabel('Workout name').fill('Shared test workout')
  await editor.getByLabel('Exercise', { exact: true }).first().fill('Squat')
  await editor.getByLabel('Reps', { exact: true }).first().fill('8')
  await editor.getByLabel('Weight (lb)', { exact: true }).first().fill('60')
  await button(editor, 'Add set').click()
  await editor.getByLabel('Exercise', { exact: true }).nth(1).fill('Bicep curl')
  await editor.getByLabel('Reps', { exact: true }).nth(1).fill('10')
  await editor.getByLabel('Weight (lb)', { exact: true }).nth(1).fill('15')
  await markDone(editor)
  await button(editor, 'Finish workout').click()
  await expect(editor).toBeHidden()

  const other = await context.newPage()
  await other.goto('./#/workouts')
  const historyRow = tab => tab.getByRole('button', { name: /^Shared test workout/ })
  for (const tab of [page, other]) {
    await historyRow(tab).click()
    await button(dialog(tab), 'Edit Workout').click()
  }

  await button(dialog(other), 'Remove set 2').click()
  await button(dialog(other), 'Save workout changes').click()
  await expect(dialog(other)).toBeHidden()

  await editor.getByLabel('Weight (lb)', { exact: true }).first().fill('65')
  await button(editor, 'Save workout changes').click()
  await expect(editor).toBeHidden()
  await page.reload()
  await historyRow(page).click()
  await expect(editor).toContainText('8 reps · 65 lb')
  await expect(editor.getByText('Bicep curl', { exact: true })).toHaveCount(0)
  await button(editor, 'Close').click()

  await nav(page, 'Progress').click()
  const coverage = page.getByRole('region', { name: 'Joint Action Coverage', exact: true })
  await expect(button(coverage, 'Hip extension 1 set')).toBeVisible()
  await expect(coverage.getByRole('button', { name: /Elbow flexion/ })).toHaveCount(0)
})
