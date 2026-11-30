import { test as base } from '@playwright/test'

export function finishSetupForLegacyTests(context) {
  return context.addInitScript(() => {
    const key = 'atlas.os.interface.v1'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ version: 1, setupDone: true, mode: 'Detailed' }))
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

// v3: top-level journal sections use the five fixed tabs.
export const tabNames = ['Home', 'Workouts', 'Nutrition', 'Progress', 'Alfred']
export const navRole = name => (tabNames.includes(name) ? 'tab' : 'link')
