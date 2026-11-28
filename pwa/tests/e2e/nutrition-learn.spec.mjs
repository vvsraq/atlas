import { expect, test } from '@playwright/test'

const title = (page, name) => page.getByRole('heading', { level: 1, name, exact: true })
const notice = 'General education, not medical or dietary advice. Talk to a doctor or registered dietitian for personal guidance.'

test('browse Nutrition Learn and return to the food log', async ({ page }) => {
  await page.goto('./#/nutrition')
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(title(page, 'Nutrition Learn')).toBeFocused()
  await expect(page.getByText(notice, { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nutrition', exact: true })).toHaveAttribute('aria-current', 'page')

  const search = page.getByRole('searchbox', { name: 'Search topics' })
  const category = page.getByLabel('Category', { exact: true })
  await search.fill('monohydrate')
  await category.selectOption('Energy')
  await expect(page.getByText('No topics match.')).toBeVisible()
  await category.selectOption('Supplements')
  await expect(page.getByText('1 topic', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: /^Creatine monohydrate/ }).click()
  await expect(title(page, 'Creatine monohydrate')).toBeFocused()
  await expect(page.getByText(notice, { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Supplement safety', exact: true }).click()
  await expect(title(page, 'Supplement safety')).toBeFocused()
  await page.goBack()
  await expect(title(page, 'Creatine monohydrate')).toBeFocused()
  await page.getByRole('link', { name: 'Back to Learn' }).click()
  await expect(search).toHaveValue('monohydrate')
  await expect(category).toHaveValue('Supplements')

  await page.getByRole('link', { name: 'Back to Nutrition' }).click()
  await expect(title(page, 'Nutrition')).toBeFocused()
  await expect(page.getByText('Today’s Intake')).toBeVisible()
})

test('open a Nutrition topic and follow its Training link offline', async ({ page, context }) => {
  await page.goto('./#/nutrition/learn/post-workout')
  await expect(title(page, 'Eating after exercise')).toBeVisible()
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.reload()
  await expect(title(page, 'Eating after exercise')).toBeVisible()
  await expect(page.getByText(notice, { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Recovery and sleep', exact: true }).click()
  await expect(title(page, 'Recovery and sleep')).toBeFocused()
  await page.goBack()
  await expect(title(page, 'Eating after exercise')).toBeFocused()
  await page.getByRole('link', { name: 'Back to Learn' }).click()
  await expect(title(page, 'Nutrition Learn')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
})
