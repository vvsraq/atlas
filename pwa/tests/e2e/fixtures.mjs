import { test as base } from '@playwright/test'

export function finishSetupForLegacyTests(context) {
  return context.addInitScript(() => {
    const key = 'atlas.os.interface.v1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, setupDone: true }))
  })
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await finishSetupForLegacyTests(context)
    await use(context)
  },
})

// 2.0: Done completes a set in the draft. Tap Done on every row that is ready before finishing.
export async function markDone(scope) {
  const buttons = scope.getByRole('button', { name: /^Mark set \d+ done$/ })
  const count = await buttons.count()
  for (let index = count - 1; index >= 0; index--) {
    const button = buttons.nth(index)
    if (await button.isEnabled()) await button.click()
  }
}

// 2.1: the five main sections are tabs in a floating bar. Journal shortcuts such as Nutrition stay links.
export const tabNames = ['Home', 'Workouts', 'Library', 'Friends', 'You']
export const navRole = name => (tabNames.includes(name) ? 'tab' : 'link')
