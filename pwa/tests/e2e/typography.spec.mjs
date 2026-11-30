import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

const visit = (page, route = '') => page.goto('./#/' + route)
const button = (scope, name) => scope.getByRole('button', { name, exact: true })

async function openWorkout(page) {
  await visit(page)
  await button(page, 'Start workout').click()
  return page.getByRole('dialog')
}

async function checkFields(scope) {
  const fields = await scope.locator('input:visible, textarea:visible, select:visible').evaluateAll(nodes =>
    nodes.map(node => ({
      name: node.getAttribute('aria-label') ?? node.name ?? node.tagName,
      size: parseFloat(getComputedStyle(node).fontSize),
      placeholder: node.placeholder ? parseFloat(getComputedStyle(node, '::placeholder').fontSize) : null,
    })),
  )
  for (const { name, size, placeholder } of fields) {
    expect(size, name).toBeGreaterThanOrEqual(16)
    if (placeholder !== null) expect(placeholder, name).toBeGreaterThanOrEqual(15)
  }
}

function rgbColors(value) {
  return [...value.matchAll(/(rgba?|color)\(\s*(?:srgb\s+)?([\d.]+)(%?)[ ,]+([\d.]+)%?[ ,]+([\d.]+)%?[^)]*\)/g)]
    .map(([, syntax, red, percent, green, blue]) => {
      const scale = percent ? 100 : syntax === 'color' ? 1 : 255
      return [red, green, blue].map(channel => Number(channel) / scale)
    })
}

function isBlue([r, g, b]) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  if (!delta || delta / (1 - Math.abs(max + min - 1)) <= 0.2) return false
  const sector = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  const hue = (sector * 60 + 360) % 360
  return hue >= 200 && hue <= 290
}

const focusStyle = locator => locator.evaluate(node => {
  const { outlineStyle, outlineWidth, outlineColor, borderColor, boxShadow } = getComputedStyle(node)
  return { outlineStyle, outlineWidth, outlineColor, borderColor, boxShadow }
})

test('journal screens and editors have iPhone-safe field sizes', async ({ page }) => {
  const editor = await openWorkout(page)
  await button(editor, 'Add set').click()
  await expect(editor.getByLabel('Reps', { exact: true }).first()).toBeVisible()
  await checkFields(editor)
  await button(editor, 'Close').click()
  await checkFields(page)

  await visit(page, 'library')
  const search = page.getByRole('searchbox', { name: 'Search exercises' })
  await search.fill('face pull')
  await checkFields(page)

  await visit(page, 'alfred')
  await expect(page.getByRole('textbox', { name: 'Ask Alfred' })).toBeVisible()
  await checkFields(page)

  await visit(page, 'settings')
  await expect(page.getByLabel('Theme')).toBeVisible()
  await checkFields(page)

  await visit(page, 'nutrition')
  await button(page, 'Meals').click()
  await button(page.getByRole('dialog'), 'Log Meal').click()
  await expect(page.getByLabel('Meal name')).toBeVisible()
  await checkFields(page.getByRole('dialog'))
})

test('system-first type uses a self-hosted Inter fallback and the Ridgeline mark', async ({ page }) => {
  await visit(page)
  const font = await page.locator('body').evaluate(async body => {
    const faces = await document.fonts.load('700 26px Inter')
    return { family: getComputedStyle(body).fontFamily, interLoaded: faces.some(face => face.status === 'loaded') }
  })
  expect(font.family).toMatch(/^-apple-system\b/)
  expect(font.family).toContain('Inter')
  expect(font.interLoaded).toBe(true)
  for (const route of ['', 'alfred']) {
    await visit(page, route)
    const mark = page.locator('.wordmark img')
    await expect(mark).toHaveAttribute('src', /ridgeline-mark\.png$/)
    await expect(mark).toBeVisible()
    expect(await mark.evaluate(node => node.naturalWidth)).toBeGreaterThan(0)
  }
})

for (const theme of ['light', 'dark']) {
  test(`pointer, field and keyboard focus use the Atlas palette in ${theme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme })
    const editor = await openWorkout(page)
    const field = editor.getByLabel('Workout name')
    const close = button(editor, 'Close')
    const root = page.locator('html')
    await expect(root).toHaveAttribute('data-theme', theme)
    await close.focus()
    const before = await focusStyle(field)
    await field.click()
    const focused = await focusStyle(field)
    expect(focused.outlineStyle).toBe('none')
    expect(focused.borderColor).not.toBe(before.borderColor)

    const addSet = button(editor, 'Add set')
    await addSet.click()
    // WebKit leaves buttons unfocused on pointer activation. Focus it explicitly after the click.
    await addSet.focus()
    const pointerButton = await focusStyle(addSet)
    expect(pointerButton.outlineStyle).toBe('none')
    for (const style of [focused, pointerButton]) {
      expect(rgbColors([style.outlineColor, style.borderColor, style.boxShadow].join(' ')).some(isBlue)).toBe(false)
    }
    const palette = await root.evaluate(node => {
      const styles = getComputedStyle(node)
      const colors = Object.fromEntries(['--accent', '--ink', '--focus-ring'].map(token => {
        const sample = document.createElement('span')
        sample.style.color = 'var(' + token + ')'
        document.body.append(sample)
        const color = getComputedStyle(sample).color
        sample.remove()
        return [token, color]
      }))
      return { accent: styles.accentColor, caret: styles.caretColor, colors }
    })
    expect(palette.accent).toBe(palette.colors['--accent'])
    expect(palette.caret).toBe(palette.colors['--ink'])

    await page.keyboard.press('Tab')
    const finish = button(editor, 'Finish workout')
    await expect(finish).toBeFocused()
    const keyboard = await focusStyle(finish)
    expect(keyboard.outlineStyle).toBe('solid')
    expect(parseFloat(keyboard.outlineWidth)).toBeGreaterThan(0)
    expect(parseFloat(keyboard.outlineWidth)).toBeLessThanOrEqual(2)
    expect(keyboard.outlineColor).toBe(palette.colors['--focus-ring'])
  })
}

const routes = {
  '': 'Home', workouts: 'Workouts', library: 'Exercise Library', friends: 'Friends', settings: 'Settings',
  nutrition: 'Nutrition', progress: 'Progress', alfred: 'Alfred', steps: 'Steps',
  calories: 'Calories', profile: 'Profile',
}
const statValues = '.metric-text strong, .intake strong, .step-stat strong, .calorie-stats strong, .profile-stats strong'

for (const width of [390, 320]) {
  for (const font of ['default', 'wide']) {
    test(`screens and stat cards fit at ${width}px (${font} font)`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 640 })
      for (const [route, title] of Object.entries(routes)) {
        await visit(page, route)
        await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
        if (font === 'wide') {
          await page.addStyleTag({ content: ':root,body,button,input{font-family:"DejaVu Sans",sans-serif !important}' })
        }
        const layout = await page.evaluate(selector => ({
          viewport: document.documentElement.clientWidth,
          pageWidth: document.documentElement.scrollWidth,
          overflowing: [...document.querySelectorAll('.panel, .metric')]
            .filter(node => node.scrollWidth > node.clientWidth + 1)
            .map(node => node.className),
          sizes: [...document.querySelectorAll(selector)].map(node => parseFloat(getComputedStyle(node).fontSize)),
          values: [...document.querySelectorAll(selector)].map(node => {
            const card = node.closest('.metric, .intake, .step-stat, .calorie-stats > div, .profile-stats > div')
            const bounds = card.getBoundingClientRect()
            // Calories deliberately puts its unit on a separate line.
            const range = document.createRange()
            const number = node.querySelector('[aria-hidden="true"]') ?? node.firstChild
            range.selectNodeContents(number)
            const unit = node.querySelector('small')
            const rects = [...range.getClientRects()]
            if (unit) {
              range.selectNodeContents(unit)
              rects.push(...range.getClientRects())
            }
            return {
              text: number.textContent,
              wraps: rects.length > (unit ? 2 : 1),
              overflows: node.scrollWidth > node.clientWidth || card.scrollWidth > card.clientWidth
                || rects.some(rect => rect.left < bounds.left || rect.right > bounds.right),
            }
          }),
          splitStepValues: [...document.querySelectorAll('.step-stat strong')].filter(node => {
            const range = document.createRange()
            range.selectNodeContents(node)
            return range.getClientRects().length > 1
          }).map(node => node.textContent),
        }), statValues)
        expect(layout.viewport, route).toBe(width)
        expect(layout.pageWidth, route).toBeLessThanOrEqual(layout.viewport)
        expect(layout.overflowing, route).toEqual([])
        expect(layout.splitStepValues, route).toEqual([])
        expect(layout.values.filter(value => value.wraps).map(value => value.text), route).toEqual([])
        expect(layout.values.filter(value => value.overflows).map(value => value.text), route).toEqual([])
        if (['', 'nutrition', 'steps', 'calories', 'profile'].includes(route)) {
          expect(layout.sizes.length, route).toBeGreaterThan(0)
          for (const size of layout.sizes) expect(size, route).toBeGreaterThanOrEqual(24)
        }
      }
    })
  }
}

test('Home and You use readable list labels and descriptions', async ({ page }) => {
  for (const route of ['', 'settings']) {
    await visit(page, route)
    const labels = page.locator(route ? '.settings-group label, .settings-link' : '.row-label')
    const subtitles = page.locator(route ? '.settings-group .form-note' : '.row-label small')
    expect(await labels.count()).toBeGreaterThan(0)
    expect(await subtitles.count()).toBeGreaterThan(0)
    for (const [nodes, minimum] of [[labels, 17], [subtitles, 14]]) {
      for (const size of await nodes.evaluateAll(items => items.map(node => parseFloat(getComputedStyle(node).fontSize)))) {
        expect(size, route).toBeGreaterThanOrEqual(minimum)
      }
    }
  }
})

const typography = locator => locator.evaluateAll(nodes => nodes.map(node => {
  const { fontFamily, fontWeight, color } = getComputedStyle(node)
  return { fontFamily, weight: Number(fontWeight), color }
}))

async function checkCalendar(page, { selectedStatus, expectedHeight = 72, minBlockPadding = 5.75 }) {
  const pills = page.locator('.calendar button')
  await expect(pills).toHaveCount(7)
  await expect(page.locator('.calendar button[aria-pressed="true"]')).toHaveCount(1)
  if (selectedStatus) {
    await expect(page.locator('.calendar button[aria-pressed="true"] small')).toHaveText(selectedStatus)
  }
  await page.evaluate(() => document.fonts.ready)
  const layout = await pills.evaluateAll(nodes => nodes.map(node => {
    const { left, right, top, bottom, height } = node.getBoundingClientRect()
    const range = document.createRange()
    const textBoxes = [...node.children].flatMap(child => {
      range.selectNodeContents(child)
      return [child.getBoundingClientRect(), ...range.getClientRects()]
    })
    return {
      name: node.getAttribute('aria-label'),
      height,
      overflow: node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight,
      inlinePadding: Math.min(...textBoxes.flatMap(box => [box.left - left, right - box.right])),
      blockPadding: Math.min(...textBoxes.flatMap(box => [box.top - top, bottom - box.bottom])),
    }
  }))
  for (const { name, height, overflow, inlinePadding, blockPadding } of layout) {
    expect(height, name).toBeCloseTo(expectedHeight, 0)
    expect(overflow, name).toBe(false)
    expect(inlinePadding, name).toBeGreaterThanOrEqual(5.75)
    expect(blockPadding, name).toBeGreaterThanOrEqual(minBlockPadding)
  }
}

for (const width of [390, 320]) {
  for (const font of ['default', 'wide']) {
    for (const theme of ['Dark', 'Light']) {
      test(`calendar and label polish at ${width}px (${font} font, ${theme} theme)`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 640 })
        // Measure the resting layout after a tap, outside the press animation.
        await page.emulateMedia({ colorScheme: theme.toLowerCase(), reducedMotion: 'reduce' })
        await page.clock.setFixedTime(new Date(2025, 10, 25, 12))
        await visit(page, 'settings')
        await page.getByLabel('Theme').selectOption(theme)
        await page.reload()
        await expect(page.getByLabel('Theme')).toHaveValue(theme)
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme.toLowerCase())
        if (font === 'wide') {
          await page.addStyleTag({ content: '* { font-family: "DejaVu Sans", sans-serif !important }' })
        }
        const headingNode = page.getByRole('heading', { level: 1, name: 'Settings', exact: true })
        const [heading] = await typography(headingNode)
        expect(heading.weight).toBeGreaterThanOrEqual(700)
        for (const name of ['Theme', 'Logging mode', 'Lifting experience']) {
          const labelNode = page.locator('.settings-group label').filter({ has: page.getByLabel(name) })
          const [label] = await typography(labelNode)
          expect(label.fontFamily, name).toBe(heading.fontFamily)
          expect(label.color, name).toBe(heading.color)
          expect(label.weight, name).toBeGreaterThanOrEqual(700)
        }

        await visit(page, 'library')
        const row = page.locator('.row-label').filter({ has: page.locator('small') }).first()
        await expect(row).toBeVisible()
        const [title] = await typography(row)
        const [subtitle] = await typography(row.locator('small'))
        expect(title.color).toBe(heading.color)
        expect(title.weight).toBeGreaterThanOrEqual(700)
        expect(subtitle.color).not.toBe(title.color)
        expect(subtitle.weight).toBeLessThan(600)

        await visit(page)
        await expect(page.locator('.calendar small').filter({ hasText: /^Open$/ })).toHaveCount(6)
        await checkCalendar(page, { selectedStatus: 'Today' })
        await page.locator('.calendar button').filter({ hasText: 'Open' }).first().click()
        await checkCalendar(page, { selectedStatus: 'Open' })

        await visit(page, 'nutrition')
        await expect(page.getByRole('heading', { level: 1, name: 'Nutrition' })).toBeVisible()
        await expect(page.locator('.calendar small')).toHaveCount(0)
        await checkCalendar(page, { expectedHeight: 44, minBlockPadding: 1 })

        await visit(page, 'settings')
        await button(page, 'Monday').click()
        await button(page, 'Switch journal').click()
        await button(page.getByRole('dialog'), 'Open My Journal').click()
        await visit(page)
        await expect(page.locator('.calendar small').filter({ hasText: /^Rest$/ })).toHaveCount(5)
        await page.locator('.calendar button').filter({ hasText: 'Train' }).click()
        await checkCalendar(page, { selectedStatus: 'Train' })
      })
    }
  }
}
