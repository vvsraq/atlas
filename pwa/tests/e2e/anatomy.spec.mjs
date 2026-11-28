import { expect, test } from '@playwright/test'

const heading = (page, name) => page.getByRole('heading', { name, exact: true })

test('browse muscle and joint action details and follow links through the Exercise Library', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('./#/workouts')
  await page.getByRole('link', { name: 'Anatomy', exact: true }).click()
  await expect(heading(page, 'Anatomy')).toBeVisible()

  const muscles = page.getByRole('region', { name: 'Muscle results' })
  await expect(muscles.getByRole('link', { name: /Tibialis anterior/ })).toBeVisible()
  await page.getByLabel('Search muscles').fill('no-such-muscle')
  await expect(muscles.getByText('No muscles match.')).toBeVisible()
  await page.getByLabel('Search muscles').fill('')
  await page.getByLabel('Muscle group').selectOption('chest')
  await expect(muscles.getByRole('link', { name: /Pectoralis major/ }).first()).toBeVisible()
  await expect(muscles.getByRole('link', { name: /Tibialis anterior/ })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.getByLabel('Search muscles').fill('front delt')
  await page.getByLabel('Muscle group').selectOption('shoulders')
  await page.getByLabel('Region').selectOption('Forearm')
  await expect(page.getByText('No muscles match.')).toBeVisible()
  await page.getByLabel('Region').selectOption('Shoulder')
  await expect(page.getByRole('status')).toHaveText('1 muscle')
  await page.getByRole('link', { name: /Deltoid \(anterior fibers\)/ }).click()
  await expect(heading(page, 'Deltoid (anterior fibers)')).toBeVisible()
  await expect(heading(page, 'Attachments')).toBeVisible()
  await expect(heading(page, 'Deltoid (anterior fibers)')).toBeFocused()
  await page.getByRole('link', { name: 'Dumbbell bench press', exact: true }).click()
  await expect(heading(page, 'Dumbbell bench press')).toBeFocused()
  await page.getByRole('link', { name: 'Back to Anatomy' }).click()
  await expect(heading(page, 'Deltoid (anterior fibers)')).toBeFocused()
  await page.getByRole('link', { name: 'Shoulder horizontal adduction', exact: true }).click()
  await expect(heading(page, 'Shoulder horizontal adduction')).toBeVisible()
  await expect(heading(page, 'Everyday example')).toBeVisible()

  await page.getByRole('link', { name: 'Dumbbell bench press', exact: true }).click()
  await expect(heading(page, 'Dumbbell bench press')).toBeVisible()
  await expect(page.getByRole('article')).toContainText('Dumbbell')
  await page.getByRole('link', { name: 'Deltoid (anterior fibers)', exact: true }).click()
  await expect(heading(page, 'Deltoid (anterior fibers)')).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Dumbbell bench press')).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Shoulder horizontal adduction')).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Deltoid (anterior fibers)')).toBeVisible()
  await page.getByRole('link', { name: 'Back to Anatomy' }).click()
  await expect(heading(page, 'Anatomy')).toBeVisible()

  await page.getByRole('link', { name: 'Joint actions', exact: true }).click()
  const actions = page.getByRole('region', { name: 'Joint action results' })
  await expect(actions.getByRole('link', { name: 'Wrist extension Wrist' })).toBeVisible()
  await page.getByLabel('Search joint actions').fill('no-such-action')
  await expect(actions.getByText('No joint actions match.')).toBeVisible()
  await page.getByLabel('Search joint actions').fill('extension')
  await page.getByRole('combobox', { name: 'Joint', exact: true }).selectOption('Wrist')
  await expect(page.getByRole('status')).toHaveText('1 joint action')
  await page.getByRole('link', { name: 'Wrist extension Wrist' }).click()
  await expect(heading(page, 'Wrist extension')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)

  await page.getByRole('link', { name: 'Back to Anatomy' }).click()
  await expect(page.getByLabel('Search joint actions')).toHaveValue('extension')
  await expect(page.getByRole('combobox', { name: 'Joint', exact: true })).toHaveValue('Wrist')
  await page.getByRole('link', { name: 'Back to Workouts' }).click()
  await expect(heading(page, 'Workouts')).toBeVisible()
})

test('a saved dumbbell bench press in Coverage links to its Anatomy detail', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-07T15:00:00Z'))
  await page.addInitScript(() => {
    localStorage.setItem('atlas.os.react.v1', JSON.stringify({
      demo: false,
      sample: { meals: [], workouts: [], days: {}, chats: [] },
      personal: {
        meals: [], days: {}, chats: [],
        workouts: [{
          id: 'sample-bench', name: 'Sample bench workout', day: '2026-01-05',
          sets: [{ id: 'sample-set', exercise: 'Dumbbell bench press', reps: 8, weight: 25 }],
        }],
      },
    }))
  })
  await page.goto('./#/progress')
  const coverage = page.getByRole('region', { name: 'Joint Action Coverage' })
  await coverage.getByRole('button', { name: 'Shoulder horizontal adduction 1 set' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Dumbbell bench press')
  await sheet.getByRole('link', { name: 'View in Anatomy' }).click()
  await expect(heading(page, 'Shoulder horizontal adduction')).toBeVisible()
  await expect(sheet).toBeHidden()
  await page.goBack()
  await expect(coverage).toBeVisible()
})

test('Anatomy detail hash routes and exercise links work offline', async ({ page, context }) => {
  await page.goto('./')
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.close()

  const offline = await context.newPage()
  const response = await offline.goto('./#/anatomy/actions/ankleDorsiflexion')
  expect(response?.fromServiceWorker()).toBe(true)
  await expect(heading(offline, 'Ankle dorsiflexion')).toBeVisible()
  await offline.reload()
  await expect(heading(offline, 'Ankle dorsiflexion')).toBeVisible()
  await offline.getByRole('link', { name: 'Tibialis anterior', exact: true }).click()
  await expect(heading(offline, 'Tibialis anterior')).toBeVisible()
  await offline.reload()
  await expect(heading(offline, 'Tibialis anterior')).toBeVisible()
  await offline.getByRole('link', { name: 'Tibialis raise', exact: true }).click()
  await expect(heading(offline, 'Tibialis raise')).toBeVisible()
  await offline.reload()
  await expect(heading(offline, 'Tibialis raise')).toBeVisible()
})

test('an unknown Anatomy detail offers working section links', async ({ page }) => {
  await page.goto('./#/anatomy/actions/missing')
  await expect(page.getByText('Anatomy entry unavailable.')).toBeVisible()
  await page.getByRole('link', { name: 'Joint actions', exact: true }).click()
  await expect(page.getByText('Anatomy entry unavailable.')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Ankle dorsiflexion Ankle' })).toBeVisible()
})
