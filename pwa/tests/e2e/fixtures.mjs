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
