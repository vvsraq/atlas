import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })

for (const width of [320, 390]) {
  for (const theme of ['Dark', 'Light']) {
    const detailed = (theme === 'Light') === (width === 320)
    test(`logger outlines the current set and keeps checks at ${width}px in ${theme} (${detailed ? 'Detailed' : 'Simple'})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.addInitScript(({ mode, theme }) => {
        const key = 'atlas.os.interface.v1'
        const settings = JSON.parse(localStorage.getItem(key) ?? '{}')
        localStorage.setItem(key, JSON.stringify({ ...settings, version: 1, setupDone: true, mode, theme }))
      }, { mode: detailed ? 'Detailed' : 'Simple', theme })
      await page.goto('./')
      await button(page, 'Start workout').click()
      const editor = page.getByRole('dialog')
      const first = editor.getByRole('group', { name: 'Set 1', exact: true })
      const second = editor.getByRole('group', { name: 'Set 2', exact: true })
      const ink = theme === 'Dark' ? 'rgb(165, 166, 246)' : 'rgb(80, 82, 177)'
      const canvas = theme === 'Dark' ? 'rgb(21, 21, 41)' : 'rgb(255, 255, 255)'
      const outline = `${ink} 0px 0px 0px 2px inset`
      const completed = editor.locator('.set-completed-mark')

      await button(editor, 'Add set').click()
      await expect(first).toHaveCSS('box-shadow', outline)
      await expect(first).toHaveCSS('border-top-color', ink)
      await expect(second).toHaveCSS('box-shadow', 'none')
      await expect(first.getByLabel('Reps left (RIR)')).toHaveCount(detailed ? 1 : 0)

      await second.getByLabel('Exercise', { exact: true }).fill('Synthetic press')
      await second.getByLabel('Weight (lb)').fill('45')
      await second.getByLabel('Reps', { exact: true }).fill('9')
      await expect(second).toHaveCSS('box-shadow', outline)
      await expect(first).toHaveCSS('box-shadow', 'none')
      await first.getByLabel('Weight (lb)').fill('50')
      await first.getByLabel('Reps', { exact: true }).fill('8')

      await button(first, 'Mark set 1 done').click()
      await expect(first).toHaveCSS('box-shadow', 'none')
      await expect(second).toHaveCSS('box-shadow', outline)
      await expect(button(first, 'Set 1 done')).toBeDisabled()
      await expect(completed).toHaveCount(1)
      await expect(completed).toHaveCSS('background-color', ink)
      await expect(completed.locator('svg')).toHaveCSS('color', canvas)
      await expect(completed.locator('svg')).toBeVisible()

      await button(second, 'Mark set 2 done').click()
      await expect(completed).toHaveCount(2)
      await expect(second).toHaveCSS('box-shadow', 'none')
      await page.reload()
      await button(page, 'Resume workout').click()
      await expect(completed).toHaveCount(2)
      await expect(completed.first().locator('svg')).toBeVisible()
      await expect(first).toHaveCSS('box-shadow', 'none')
      await expect(second).toHaveCSS('box-shadow', 'none')
      expect(await editor.evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(width)

      await first.getByLabel('Reps', { exact: true }).fill('10')
      await expect(first).toHaveCSS('box-shadow', outline)
      await expect(button(first, 'Mark set 1 done')).toBeEnabled()
      await expect(completed).toHaveCount(1)
      await expect(second.locator('.set-completed-mark')).toBeVisible()
    })
  }
}
