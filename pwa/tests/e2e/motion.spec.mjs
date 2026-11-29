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

    test('Done on a Demo set shows feedback on that row, and an edit reopens it', async ({ page }) => {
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
      const done = row.getByRole('button', { name: /^Mark set 2 done$/ })
      await expect(done).toBeDisabled()
      await row.getByLabel('Exercise', { exact: true }).fill('Synthetic row')
      await row.getByLabel('Reps', { exact: true }).fill('8')
      await row.getByLabel('Weight (lb)', { exact: true }).fill('40')
      await expect(editor.locator('.set-saved-wash')).toHaveCount(0)
      await done.click()

      // The decorative wash stays mounted after its opacity animation ends.
      await expect(row.locator('.set-saved-wash')).toHaveCount(1)
      await expect(row.locator('.set-saved-check')).toHaveCSS('animation-name', reducedMotion === 'reduce' ? 'none' : 'check-pop')
      await expect(row.locator('.set-saved-wash')).toHaveCSS('animation-name', 'wash-out')
      await expect(row.getByRole('status')).toHaveText('Set saved')
      await expect(row.getByRole('button', { name: 'Set 2 done' })).toBeDisabled()
      expect(await page.evaluate(() => window.vibrations)).toEqual(reducedMotion === 'reduce' ? [] : [10])
      const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('atlas.os.react.session.v1')).sample.sets[1])
      expect(await stored()).toMatchObject({ reps: 8, weight: 40, done: true })

      // Editing a Done set reopens it until Done is tapped again.
      await row.getByLabel('Reps', { exact: true }).fill('9')
      await expect(row.getByRole('status')).toBeEmpty()
      await expect(row.locator('.set-saved-check')).toHaveCount(0)
      expect(await stored()).toMatchObject({ reps: 9, done: false })
      await row.getByRole('button', { name: /^Mark set 2 done$/ }).click()
      await expect(row.getByRole('status')).toHaveText('Set saved')
      expect(await page.evaluate(() => window.vibrations)).toEqual(reducedMotion === 'reduce' ? [] : [10, 10])

      await page.evaluate(() => {
        const setItem = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (key === 'atlas.os.react.session.v1') throw new DOMException('Test storage failure', 'QuotaExceededError')
          return setItem.call(this, key, value)
        }
      })
      await row.getByLabel('Reps', { exact: true }).fill('10')
      await expect(editor.getByRole('alert')).toContainText('could not save')
      await expect(row.getByRole('status')).toBeEmpty()
      await expect(editor.locator('.set-saved-check')).toHaveCount(0)
    })
  })
}
