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

function isGray(rgb) {
  return Math.max(...rgb) - Math.min(...rgb) <= 1 / 255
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

test('system-first type uses a self-hosted Inter fallback and a bold wordmark', async ({ page }) => {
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
    const wordmark = await page.locator('.wordmark').evaluate(node => {
      const { fontWeight, transform } = getComputedStyle(node)
      return { weight: Number(fontWeight), transform }
    })
    expect(wordmark.weight).toBeGreaterThanOrEqual(600)
    expect(wordmark.transform).toBe('none')
  }
})

for (const theme of ['light', 'dark']) {
  test(`pointer, field and keyboard focus are monochrome in ${theme} mode`, async ({ page }) => {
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
    const accents = await root.evaluate(node => {
      const { accentColor, caretColor } = getComputedStyle(node)
      return [accentColor, caretColor]
    })
    for (const color of accents) {
      const channels = rgbColors(color)
      expect(channels).toHaveLength(1)
      expect(isGray(channels[0])).toBe(true)
    }

    await page.keyboard.press('Tab')
    const finish = button(editor, 'Finish workout')
    await expect(finish).toBeFocused()
    const keyboard = await focusStyle(finish)
    expect(keyboard.outlineStyle).toBe('solid')
    expect(parseFloat(keyboard.outlineWidth)).toBeGreaterThan(0)
    expect(parseFloat(keyboard.outlineWidth)).toBeLessThanOrEqual(2)
    expect(rgbColors(keyboard.outlineColor)).toHaveLength(1)
    expect(isGray(rgbColors(keyboard.outlineColor)[0])).toBe(true)
  })
}

const routes = {
  '': 'Home', workouts: 'Workouts', library: 'Exercise Library', friends: 'Friends', settings: 'You',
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
            const number = node.firstChild
            range.selectNodeContents(number)
            const unit = node.querySelector('small')
            const rects = [...range.getClientRects()]
            if (unit) {
              range.selectNodeContents(unit)
              rects.push(...range.getClientRects())
            }
            return {
              text: node.textContent,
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
