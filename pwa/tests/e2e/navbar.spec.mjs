import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

// v3: fixed native-style tab bar, press-and-slide, and the retained Friends route.
const journalKey = 'atlas.os.react.v1'
const bar = page => page.getByRole('navigation', { name: 'Main navigation' })
const tablist = page => bar(page).getByRole('tablist')
const tab = (page, name) => bar(page).getByRole('tab', { name, exact: true })
const highlight = page => bar(page).locator('.tab-highlight')
const names = ['Home', 'Workouts', 'Nutrition', 'Progress', 'Alfred']

async function center(locator) {
  const box = await locator.boundingBox()
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box }
}
const reduced = page => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

const emptyJournal = () => ({ meals: [], workouts: [], days: {}, chats: [] })
const savedJournal = {
  demo: false,
  sample: emptyJournal(),
  personal: {
    ...emptyJournal(),
    workouts: [
      { id: 'w1', day: '2026-01-02', name: 'Synthetic push', sets: [
        { id: 'a', exercise: 'Bench press', reps: 8, weight: 100 },
      ] },
      { id: 'w2', day: '2026-01-05', name: 'Synthetic pull', sets: [
        { id: 'b', exercise: 'Barbell row', reps: 10, weight: 90 },
        { id: 'c', exercise: 'Barbell row', reps: 8, weight: 100 },
        { id: 'd', exercise: 'Lat pulldown', reps: 12, weight: 80 },
      ] },
    ],
  },
  profile: { name: 'Synthetic Sam', handle: '@sam.test', bio: '' },
  goals: { steps: 0, calories: 0, protein: 0, carbs: 0, fat: 0, sleep: 0, water: 0 },
  reminders: false,
  preference: '',
}

test('the fixed bar has five tabs in a clear order', async ({ page }) => {
  await page.goto('./')
  const list = tablist(page)
  await expect(list.getByRole('tab')).toHaveText(names)
  await expect(tab(page, 'Home')).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', { selected: true })).toHaveCount(1)
  await expect(list).toHaveCSS('touch-action', 'none')

  const viewport = page.viewportSize()
  const box = await bar(page).boundingBox()
  expect(box.x).toBe(0)
  expect(box.x + box.width).toBe(viewport.width)
  expect(box.y + box.height).toBe(viewport.height)
  expect(box.height).toBeLessThan(90)
  await expect(highlight(page)).toHaveAttribute('data-index', '0')
  const mine = await center(tab(page, 'Home'))
  const lit = await highlight(page).boundingBox()
  expect(Math.abs(lit.x + lit.width / 2 - mine.x)).toBeLessThan(2)
})

test('tapping a tab selects it and updates the highlight', async ({ page }) => {
  await page.goto('./')
  await tab(page, 'Workouts').click()
  await expect(page).toHaveURL(/#\/workouts$/)
  await expect(tab(page, 'Workouts')).toHaveAttribute('aria-selected', 'true')
  await expect(tab(page, 'Home')).toHaveAttribute('aria-selected', 'false')
  await expect(highlight(page)).toHaveAttribute('data-index', '1')
  await tab(page, 'Alfred').click()
  await expect(page).toHaveURL(/#\/alfred$/)
  await expect(highlight(page)).toHaveAttribute('data-index', '4')
})

test('press and slide: the highlight follows the pointer and the release tab is selected', async ({ page }) => {
  await page.goto('./')
  const start = await center(tab(page, 'Home'))
  const library = await center(tab(page, 'Nutrition'))
  const progress = await center(tab(page, 'Progress'))
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move((start.x + library.x) / 2, start.y, { steps: 4 })
  const between = await highlight(page).boundingBox()
  if (!(await reduced(page))) {
    // Following the finger: it sits between Workouts and Nutrition, not snapped to one tab.
    const middle = between.x + between.width / 2
    expect(middle).toBeGreaterThan(start.x + 10)
    expect(middle).toBeLessThan(library.x - 10)
  }
  await page.mouse.move(library.x, library.y, { steps: 6 })
  await expect(highlight(page)).toHaveAttribute('data-index', '2')
  await expect(tablist(page)).toHaveAttribute('data-dragging', 'true')
  // Nothing is selected until release.
  await expect(tab(page, 'Home')).toHaveAttribute('aria-selected', 'true')
  await expect(page).not.toHaveURL(/#\/nutrition/)
  await page.mouse.move(progress.x, progress.y, { steps: 6 })
  await expect(highlight(page)).toHaveAttribute('data-index', '3')
  await page.mouse.up()
  await expect(page).toHaveURL(/#\/progress$/)
  await expect(tab(page, 'Progress')).toHaveAttribute('aria-selected', 'true')
  await expect(tablist(page)).not.toHaveAttribute('data-dragging', 'true')
  await expect(highlight(page)).toHaveAttribute('data-index', '3')
  await expect(page.getByRole('heading', { name: 'Progress', exact: true })).toBeVisible()
})

test('sliding past the ends clamps, and sliding back left selects an earlier tab', async ({ page }) => {
  await page.goto('./#/progress')
  const you = await center(tab(page, 'Alfred'))
  const home = await center(tab(page, 'Home'))
  const progress = await center(tab(page, 'Progress'))
  await page.mouse.move(progress.x, progress.y)
  await page.mouse.down()
  await page.mouse.move(you.box.x + you.box.width + 30, you.y, { steps: 5 })
  await expect(highlight(page)).toHaveAttribute('data-index', '4')
  await page.mouse.move(home.box.x - 30, home.y, { steps: 12 })
  await expect(highlight(page)).toHaveAttribute('data-index', '0')
  await page.mouse.up()
  await expect(page).toHaveURL(/#\/$/)
  await expect(tab(page, 'Home')).toHaveAttribute('aria-selected', 'true')
})

test('releasing far above the bar cancels the slide', async ({ page }) => {
  await page.goto('./')
  const start = await center(tab(page, 'Home'))
  const library = await center(tab(page, 'Nutrition'))
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(library.x, library.y, { steps: 4 })
  await page.mouse.move(library.x, library.y - 250, { steps: 4 })
  await page.mouse.up()
  await expect(tab(page, 'Home')).toHaveAttribute('aria-selected', 'true')
  await expect(highlight(page)).toHaveAttribute('data-index', '0')
  await expect(page).not.toHaveURL(/#\/nutrition/)
})

test('Reduce Motion: the highlight jumps from tab to tab with no slide', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(highlight(page)).toHaveCSS('transition-duration', '0s')
  const start = await center(tab(page, 'Home'))
  const workouts = await center(tab(page, 'Workouts'))
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  // Halfway between two tabs the highlight still sits exactly on one of them.
  await page.mouse.move(start.x + (workouts.x - start.x) * 0.35, start.y)
  const first = await highlight(page).boundingBox()
  expect(Math.abs(first.x + first.width / 2 - start.x)).toBeLessThan(2)
  await page.mouse.move(start.x + (workouts.x - start.x) * 0.7, start.y)
  const second = await highlight(page).boundingBox()
  expect(Math.abs(second.x + second.width / 2 - workouts.x)).toBeLessThan(2)
  await page.mouse.up()
  await expect(tab(page, 'Workouts')).toHaveAttribute('aria-selected', 'true')
})

test('with motion allowed the highlight eases between tabs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  await expect(highlight(page)).not.toHaveCSS('transition-duration', '0s')
})

test('keyboard: arrows and Home/End move focus, Enter or Space selects', async ({ page }) => {
  await page.goto('./')
  await tab(page, 'Home').focus()
  await expect(tab(page, 'Home')).toHaveAttribute('tabindex', '0')
  await expect(tab(page, 'Nutrition')).toHaveAttribute('tabindex', '-1')
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Workouts')).toBeFocused()
  await expect(page).not.toHaveURL(/workouts/)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Progress')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/progress$/)
  await expect(tab(page, 'Progress')).toHaveAttribute('aria-selected', 'true')
  // After a keyboard selection focus moves to the new screen's heading; wait for it before refocusing the bar.
  await expect(page.locator('main h1')).toBeFocused()
  await tab(page, 'Progress').focus()
  await page.keyboard.press('End')
  await expect(tab(page, 'Alfred')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(tab(page, 'Home')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tab(page, 'Alfred')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page).toHaveURL(/#\/alfred$/)
  await expect(page.locator('main h1')).toBeFocused()
  await tab(page, 'Alfred').focus()
  await page.keyboard.press('Home')
  await expect(tab(page, 'Home')).toBeFocused()
})

test('nothing is hidden behind the bar on any tab', async ({ page }) => {
  for (const route of ['', 'workouts', 'nutrition', 'progress', 'alfred']) {
    await page.goto('./#/' + route)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    const footer = page.locator('.mode-line')
    await footer.scrollIntoViewIfNeeded()
    const bottom = (await footer.boundingBox()).y + (await footer.boundingBox()).height
    const top = (await bar(page).boundingBox()).y
    expect(bottom, route || 'home').toBeLessThanOrEqual(top + 1)
    // The last real control can be tapped: the bar is not on top of it.
    const last = page.locator('main button:visible, main a:visible').last()
    const box = await last.boundingBox()
    if (box) expect(box.y + box.height, route || 'home').toBeLessThanOrEqual(top + 1)
  }
})

test('the logger stays clear of the bar', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Start workout', exact: true }).click()
  const editor = page.getByRole('dialog')
  const finish = editor.getByRole('button', { name: 'Finish workout', exact: true })
  await finish.scrollIntoViewIfNeeded()
  await expect(finish).toBeVisible()
  const box = await finish.boundingBox()
  const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.textContent?.trim(), { x: box.x + box.width / 2, y: box.y + box.height / 2 })
  expect(hit).toBe('Finish workout')
  await expect(editor.getByRole('button', { name: 'Discard Workout' })).toBeVisible()
})

test('Friends: honest empty state, sample feed card, disabled reactions, no network', async ({ page }) => {
  const outside = []
  const origin = new URL(page.url() === 'about:blank' ? 'http://127.0.0.1:4179' : page.url()).origin
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.origin !== origin && url.protocol.startsWith('http')) outside.push(request.url())
  })
  await page.goto('./')
  await page.getByRole('link', { name: 'Profile and settings' }).click()
  await page.getByRole('link', { name: 'Friends', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Friends', exact: true })).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Friends are coming when Atlas gets accounts' })).toBeVisible()
  const card = page.getByRole('article')
  await expect(card).toBeVisible()
  await expect(page.getByTestId('feed-sample')).toBeVisible()
  await expect(card.getByText('Volume', { exact: true })).toBeVisible()
  await expect(card.getByText('Today', { exact: false }).first()).toBeVisible()
  await expect(card.locator('.feed-exercises li')).toHaveCount(2)
  await card.getByRole('button', { name: 'See 2 more exercises' }).click()
  await expect(card.locator('.feed-exercises li')).toHaveCount(4)
  await expect(card.getByRole('button', { name: 'Show fewer exercises' })).toBeVisible()
  for (const name of ['Like', 'Comment', 'Share']) {
    await expect(card.getByRole('button', { name: new RegExp('^' + name) })).toBeDisabled()
  }
  // Only the owner's own data: no friends list, no accounts, no network.
  await expect(page.getByRole('list', { name: /friends/i })).toHaveCount(0)
  expect(outside).toEqual([])
})

test('Friends previews the latest workout in your local journal', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-07T15:00:00Z'))
  await page.addInitScript(({ key, state }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(state))
  }, { key: journalKey, state: savedJournal })
  await page.goto('./#/friends')
  const card = page.getByRole('article')
  await expect(card).toContainText('@sam.test')
  await expect(card).toContainText('Synthetic pull')
  await expect(card).toContainText('2 days ago')
  await expect(page.getByTestId('feed-sample')).toHaveCount(0)
  // 90×10 + 100×8 + 80×12 = 2,660 lb across 3 sets and 2 exercises.
  await expect(card).toContainText('2,660 lb')
  await expect(card.locator('.feed-exercises li')).toHaveCount(2)
  await expect(card.getByRole('button', { name: /See \d+ more/ })).toHaveCount(0)
  await expect(card).toContainText('2 × Barbell row')
  await expect(card).toContainText('1 × Lat pulldown')
  // The preview reads the journal; it never writes it.
  const after = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), journalKey)
  expect(after.personal.workouts).toEqual(savedJournal.personal.workouts)
})

test('a real touch slide selects the tab under the finger (Chromium touch events)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can inject raw touch events; WebKit is covered by the pointer slide above.')
  await page.goto('./')
  const cdp = await page.context().newCDPSession(page)
  const start = await center(tab(page, 'Home'))
  const library = await center(tab(page, 'Nutrition'))
  const you = await center(tab(page, 'Alfred'))
  const touch = (type, point) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [{ x: point.x, y: point.y }] : [] })
  await touch('touchStart', start)
  await touch('touchMove', { x: (start.x + library.x) / 2, y: start.y })
  await touch('touchMove', library)
  await expect(highlight(page)).toHaveAttribute('data-index', '2')
  await expect(tab(page, 'Home')).toHaveAttribute('aria-selected', 'true')
  await touch('touchMove', you)
  await touch('touchEnd')
  await expect(page).toHaveURL(/#\/alfred$/)
  await expect(tab(page, 'Alfred')).toHaveAttribute('aria-selected', 'true')
  // A plain tap still works.
  await touch('touchStart', start)
  await touch('touchEnd')
  await expect(page).toHaveURL(/#\/$/)
})


test('the visible name is Atlas™ and Home Screen labels stay Atlas', async ({ page }) => {
  await page.goto('./')
  await expect(page).toHaveTitle('Atlas™')
  await expect(page.getByRole('link', { name: 'Atlas™ Home' }).locator('img')).toHaveAttribute('src', /ridgeline-mark\.png$/)
  const meta = await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content')
  expect(meta).toBe('Atlas')
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector('link[rel=manifest]').href
    return fetch(href).then(r => r.json())
  })
  expect(manifest.name).toBe('Atlas™')
  expect(manifest.short_name).toBe('Atlas')
})
