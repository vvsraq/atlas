import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

for (const reducedMotion of ['reduce', 'no-preference']) {
  test.describe(reducedMotion, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
    })

    test('Nutrition Learn detail respects the motion preference across links', async ({ page }) => {
      await page.goto('./#/nutrition')
      await page.getByRole('link', { name: 'Learn', exact: true }).click()
      await page.getByRole('searchbox', { name: 'Search topics' }).fill('monohydrate')
      await page.getByRole('combobox', { name: 'Category' }).selectOption('Supplements')
      await page.getByRole('link', { name: /^Creatine monohydrate/ }).click()

      const animationName = reducedMotion === 'reduce' ? 'none' : 'detail-enter'
      const detail = name => page.getByRole('article', { name, exact: true })
      await expect(detail('Creatine monohydrate')).toHaveCSS('animation-name', animationName)
      await page.getByRole('link', { name: 'Supplement safety', exact: true }).click()
      await expect(detail('Supplement safety')).toHaveCSS('animation-name', animationName)
      await page.goBack()
      await expect(detail('Creatine monohydrate')).toHaveCSS('animation-name', animationName)
    })

    test('a saved Demo set and an update show feedback on the edited row', async ({ page }) => {
      await page.addInitScript(() => {
        window.vibrations = []
        navigator.vibrate = duration => {
          window.vibrations.push(duration)
          return true
        }
      })
      await page.goto('./')
      await page.getByRole('button', { name: 'Start workout', exact: true }).click()
      const editor = page.getByRole('dialog')
      await editor.getByRole('button', { name: 'Add set', exact: true }).click()
      const row = editor.getByRole('group', { name: 'Set 2', exact: true })
      await row.getByLabel('Exercise', { exact: true }).fill('Synthetic row')
      await row.getByLabel('Reps', { exact: true }).fill('8')
      await row.getByLabel('Weight (lb)', { exact: true }).fill('40')
      await editor.getByLabel('Workout name').focus()

      // The decorative wash stays mounted after its opacity animation ends.
      await expect(editor.locator('.set-saved-wash')).toHaveCount(1)
      const savedRow = editor.locator('fieldset').filter({ has: page.locator('.set-saved-wash') })
      await expect(savedRow.getByLabel('Exercise', { exact: true })).toHaveValue('Synthetic row')
      await expect(savedRow.getByRole('status')).toHaveText('Set saved')
      await savedRow.getByLabel('Reps', { exact: true }).fill('9')
      await editor.getByLabel('Workout name').focus()

      expect(await page.evaluate(() => window.vibrations)).toEqual(reducedMotion === 'reduce' ? [] : [10, 10])
      const savedReps = await page.evaluate(() => (
        JSON.parse(localStorage.getItem('atlas.os.react.session.v1')).sample.sets[1].reps
      ))
      expect(savedReps).toBe(9)

      await savedRow.getByLabel('Reps', { exact: true }).fill('')
      await editor.getByLabel('Workout name').focus()
      await expect(row.getByRole('status')).toBeEmpty()
      await expect(editor.locator('.set-saved-check')).toHaveCount(0)
      expect(await page.evaluate(() => window.vibrations)).toEqual(reducedMotion === 'reduce' ? [] : [10, 10])

      await row.getByLabel('Reps', { exact: true }).fill('9')
      await editor.getByLabel('Workout name').focus()
      await expect(row.getByRole('status')).toHaveText('Set saved')
      await page.evaluate(() => {
        const setItem = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (key === 'atlas.os.react.session.v1') throw new DOMException('Test storage failure', 'QuotaExceededError')
          return setItem.call(this, key, value)
        }
      })
      await row.getByLabel('Reps', { exact: true }).fill('10')
      await editor.getByLabel('Workout name').focus()
      await expect(editor.getByRole('alert')).toContainText('could not save')
      await expect(row.getByRole('status')).toBeEmpty()
      await expect(editor.locator('.set-saved-check')).toHaveCount(0)
    })
  })
}
