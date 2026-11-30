import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'
import { sampleLatPulldown } from '../fixtures/strengthHistory.mjs'

const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const dialog = page => page.getByRole('dialog')

const palettes = [
  { name: 'Dark', attribute: 'dark', canvas: 'rgb(11, 11, 15)' },
  { name: 'Gold & Red', attribute: 'gold-red', canvas: 'rgb(20, 8, 12)' },
  { name: 'Black & Purple', attribute: 'black-purple', canvas: 'rgb(0, 0, 0)' },
  { name: 'White & Blue', attribute: 'white-blue', canvas: 'rgb(244, 247, 251)' },
]

async function openMyJournal(page) {
  await page.goto('./')
  await button(page, 'Demo data').click()
  await button(dialog(page), 'Open My Journal').click()
  await expect(dialog(page)).toBeHidden()
}

test('settings can switch every theme and the choice survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#/settings')
  const theme = page.getByLabel('Theme')
  await expect(theme).toHaveValue('System')
  for (const palette of palettes) {
    await theme.selectOption(palette.name)
    await expect(page.locator('html')).toHaveAttribute('data-theme', palette.attribute)
    await expect(page.locator('html')).toHaveCSS('background-color', palette.canvas)
    const content = await page.locator('meta[name="theme-color"]').getAttribute('content')
    expect(content?.toLowerCase()).toBe(palette.canvas === 'rgb(11, 11, 15)' ? '#0b0b0f'
      : palette.canvas === 'rgb(20, 8, 12)' ? '#14080c'
      : palette.canvas === 'rgb(0, 0, 0)' ? '#000000'
      : '#f4f7fb')
    const bar = await page.locator('meta[name="apple-mobile-web-app-status-bar-style"]').getAttribute('content')
    expect(bar).toBe(palette.attribute === 'white-blue' ? 'default' : 'black-translucent')
  }
  await page.reload()
  await expect(page.getByLabel('Theme')).toHaveValue('White & Blue')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'white-blue')
})

async function clipped(page, selector) {
  return page.locator(selector).evaluateAll(nodes => nodes
    .filter(node => node.getClientRects().length && node.scrollWidth > node.clientWidth + 1)
    .map(node => (node.textContent || '').trim().slice(0, 48)))
}

async function pairedHeights(page, selector) {
  return page.locator(selector).evaluateAll(nodes => {
    const rows = new Map()
    for (const node of nodes) {
      const box = node.getBoundingClientRect()
      const key = Math.round(box.top)
      const heights = rows.get(key) ?? []
      heights.push(Math.round(box.height))
      rows.set(key, heights)
    }
    return [...rows.values()].filter(heights => heights.length > 1)
  })
}

for (const [width, height] of [[390, 844], [375, 667]]) {
  test(`new screens line up at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('./')
    const pageOverflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(await pageOverflow()).toBeLessThanOrEqual(1)
    const pairs = await pairedHeights(page, '.home-board > *')
    expect(pairs.length).toBeGreaterThan(0)
    for (const heights of pairs) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1)
    expect(await clipped(page, '.tile-label, .macro-line, .tile-note, .calendar button')).toEqual([])

    await page.goto('./#/nutrition')
    await button(page, 'Saved foods').click()
    const sheet = dialog(page)
    expect(await clipped(page, '.search-tabs button')).toEqual([])
    await button(sheet, 'Search sources').click()
    await expect(sheet.getByRole('switch', { name: /Your foods/ })).toBeChecked()
    await expect(sheet.getByRole('switch', { name: /USDA/ })).toBeDisabled()
    expect(await pageOverflow()).toBeLessThanOrEqual(1)
    await button(sheet, 'Back to search').click()
    await sheet.getByLabel('Search foods and recipes').fill('banana')
    await sheet.getByRole('button', { name: 'Banana', exact: true }).click()
    await expect(sheet.getByRole('region', { name: 'Impact on targets' })).toBeVisible()
    expect(await clipped(page, '.impact-meta strong, .impact-meta span, .food-detail-head h3')).toEqual([])
    await button(sheet, 'Close').click()

    await openMyJournal(page)
    await page.evaluate(history => {
      const state = JSON.parse(localStorage.getItem('atlas.os.react.v1'))
      state.personal.workouts = history
      localStorage.setItem('atlas.os.react.v1', JSON.stringify(state))
    }, sampleLatPulldown())
    await page.reload()
    await page.getByRole('tab', { name: 'Progress', exact: true }).click()
    await page.getByRole('button', { name: /Lat pulldown/ }).click()
    await expect(dialog(page).getByRole('radio', { name: 'All workouts' })).toBeChecked()
    expect(await clipped(page, '.range-pills button, .rm-chart .segmented button')).toEqual([])
    expect(await pageOverflow()).toBeLessThanOrEqual(1)
  })
}
