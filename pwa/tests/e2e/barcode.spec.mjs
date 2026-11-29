import { expect } from '@playwright/test'
import { test } from './fixtures.mjs'

const ean = '5901234123457'
const upc = '012345678905'
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const scanner = page => page.getByRole('dialog', { name: 'Scan barcode' })
const product = {
  status: 1,
  product: {
    product_name: 'Synthetic oat drink',
    serving_size: '1 cup (250 ml)',
    serving_quantity: 250,
    serving_quantity_unit: 'ml',
    product_quantity_unit: 'ml',
    nutriments: {
      'energy-kcal_serving': 120, proteins_serving: 4, carbohydrates_serving: 16, fat_serving: 3,
    },
  },
}

async function mockLookup(page, result = product, status = 200) {
  const origin = 'https://world.openfoodfacts.org'
  // Stub before the browser sends a CORS preflight and block any request that escapes the stub.
  await page.context().route(origin + '/**', route => route.abort())
  await page.addInitScript(({ origin, result, status }) => {
    const fetch = window.fetch.bind(window)
    window.productLookups = []
    window.fetch = async (input, init) => {
      const url = new URL(String(input), location.href)
      if (url.origin !== origin) return fetch(input, init)
      window.productLookups.push({
        url: url.href,
        credentials: init?.credentials,
        referrerPolicy: init?.referrerPolicy,
        app: new Headers(init?.headers).get('x-user-agent'),
      })
      return Response.json(result, { status })
    }
  }, { origin, result, status })
  return () => page.evaluate(() => window.productLookups)
}

// Synthetic bars for one EAN-13 and one UPC-A (EAN leading zero), drawn into the decoder’s real canvas.
const leftCodes = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
function barcodeBits(code) {
  const inverse = bits => bits.replace(/[01]/g, bit => bit === '0' ? '1' : '0')
  const digits = code.padStart(13, '0')
  const parity = digits[0] === '0' ? 'LLLLLL' : 'LGGLLG'
  const left = [...digits.slice(1, 7)].map((digit, index) => parity[index] === 'L'
    ? leftCodes[Number(digit)]
    : [...inverse(leftCodes[Number(digit)])].reverse().join(''))
  const right = [...digits.slice(7)].map(digit => inverse(leftCodes[Number(digit)]))
  return '0'.repeat(12) + '101' + left.join('') + '01010' + right.join('') + '101' + '0'.repeat(12)
}

async function mockCamera(page, { code = ean, mode = 'native' } = {}) {
  await page.addInitScript(({ code, mode, bits }) => {
    window.cameraCalls = []
    window.nativeCalls = []
    window.cameraStops = 0
    if (mode === 'native') {
      window.BarcodeDetector = class {
        static async getSupportedFormats() { return ['upc_a', 'ean_13'] }
        constructor({ formats }) { window.nativeCalls.push(formats) }
        async detect() { return [{ rawValue: code }] }
      }
    } else {
      Object.defineProperty(window, 'BarcodeDetector', { value: undefined })
    }
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      async getUserMedia(constraints) {
        window.cameraCalls.push(constraints)
        if (mode === 'denied') throw new DOMException('Synthetic permission failure', 'NotAllowedError')
        if (mode === 'pending') await new Promise(resolve => { window.allowCamera = resolve })
        const track = new EventTarget()
        track.stop = () => window.cameraStops++
        return { getVideoTracks: () => [track], getTracks: () => [track] }
      },
    } })
    const video = HTMLVideoElement.prototype
    Object.defineProperties(video, {
      srcObject: { configurable: true, writable: true, value: null },
      readyState: { configurable: true, get: () => 4 },
      videoWidth: { configurable: true, get: () => 476 },
      videoHeight: { configurable: true, get: () => 160 },
      play: { configurable: true, value: async () => {} },
    })
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (!(image instanceof HTMLVideoElement)) return drawImage.call(this, image, ...args)
      this.fillStyle = 'white'
      this.fillRect(0, 0, this.canvas.width, this.canvas.height)
      this.fillStyle = 'black'
      for (const [index, bit] of [...bits].entries()) {
        if (bit === '1') this.fillRect(index * 4, 20, 4, 120)
      }
    }
  }, { code, mode, bits: barcodeBits(code) })
}

for (const { width, theme, mode, code } of [
  { width: 390, theme: 'light', mode: 'native', code: ean },
  { width: 320, theme: 'dark', mode: 'fallback', code: upc },
  { width: 390, theme: 'dark', mode: 'fallback', code: ean },
  { width: 320, theme: 'light', mode: 'native', code: upc },
]) {
  test(`scans a sample barcode and logs a serving in ${mode} mode at ${width}px in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 })
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.clock.setFixedTime(new Date(2025, 10, 28, 12))
    const requests = await mockLookup(page)
    await mockCamera(page, { code, mode })
    await page.goto('./#/nutrition')
    if (width === 320) {
      await page.addStyleTag({ content: ':root,body,button,input{font-family:"DejaVu Sans",sans-serif !important}' })
    }
    await button(page, 'Demo data').click()
    await button(page.getByRole('dialog'), 'Open My Journal').click()
    await button(page, 'Tue 25').click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await button(page, 'Scan').click()

    const sheet = scanner(page)
    await expect(sheet.getByRole('heading', { name: 'Synthetic oat drink' })).toBeVisible()
    await expect(sheet.getByText('Serving size: 1 cup (250 ml)')).toBeVisible()
    expect(await page.evaluate(() => window.cameraCalls)).toEqual([
      { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } },
    ])
    expect(await page.evaluate(() => window.nativeCalls)).toEqual(mode === 'native' ? [['ean_13', 'upc_a']] : [])
    expect(await page.evaluate(() => window.cameraStops)).toBe(1)
    const lookups = await requests()
    expect(lookups).toHaveLength(1)
    expect(new URL(lookups[0].url).pathname).toBe(`/api/v2/product/${code.padStart(13, '0')}.json`)
    expect(lookups[0]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', app: expect.stringContaining('Atlas/2.4') })
    await expect(sheet).toHaveCSS('animation-name', 'none')
    expect(await sheet.evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(width)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)

    const add = button(sheet, 'Add to today’s log')
    await sheet.getByLabel('Servings').fill('0')
    await expect(add).toBeDisabled()
    await sheet.getByLabel('Servings').fill('1.5')
    for (const value of ['180 kcal', '6 g', '24 g', '4.5 g']) {
      await expect(sheet.getByText(value, { exact: true })).toBeVisible()
    }
    await add.click()
    await expect(sheet).toBeHidden()
    const meal = page.getByRole('button', { name: /^Synthetic oat drink/ })
    await expect(meal).toHaveCount(1)
    await expect(button(page, 'Fri 28')).toHaveAttribute('aria-pressed', 'true')
    await page.reload()
    await expect(meal).toBeVisible()
    await expect(page.locator('.intake')).toContainText('180 kcal')
    await meal.click()
    await expect(page.getByRole('dialog', { name: 'Synthetic oat drink' })).toContainText('Fri, Nov 28')
  })
}

test('camera denial leaves manual lookup available and a missing product can be logged manually', async ({ page }) => {
  const requests = await mockLookup(page, { status: 0 }, 404)
  await mockCamera(page, { mode: 'denied' })
  await page.goto('./#/nutrition')
  await button(page, 'Scan').click()
  const sheet = scanner(page)
  await expect(sheet.getByText(/Camera access was denied/)).toBeVisible()
  await sheet.getByLabel('Barcode').fill('1234')
  await button(sheet, 'Look up barcode').click()
  await expect(sheet.getByRole('alert')).toContainText('12 or 13 digits')
  expect(await requests()).toHaveLength(0)
  await sheet.getByLabel('Barcode').fill(upc)
  await button(sheet, 'Look up barcode').click()
  await expect(sheet.getByRole('alert')).toContainText('No product found')
  await expect(sheet.getByLabel('Barcode')).toHaveValue(upc)
  expect(await requests()).toHaveLength(1)
  await button(sheet, 'Log meal manually').click()
  const meal = page.getByRole('dialog', { name: 'Log Meal' })
  await meal.getByLabel('Meal name').fill('Synthetic offline-friendly meal')
  await button(meal, 'Save Meal').click()
  await expect(page.getByRole('button', { name: /^Synthetic offline-friendly meal/ })).toBeVisible()
})

test('an offline barcode lookup does not use the network', async ({ page }) => {
  const requests = await mockLookup(page)
  await mockCamera(page, { mode: 'denied' })
  await page.goto('./#/nutrition')
  await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { value: false }))
  await button(page, 'Scan').click()
  const sheet = scanner(page)
  await expect(sheet.getByRole('alert')).toContainText('You’re offline')
  await sheet.getByLabel('Barcode').fill(ean)
  await button(sheet, 'Look up barcode').click()
  await expect(sheet.getByRole('alert')).toContainText('Product lookup needs internet')
  await expect(sheet.getByLabel('Barcode')).toHaveValue(ean)
  await expect(button(sheet, 'Log meal manually')).toBeEnabled()
  expect(await requests()).toHaveLength(0)
  expect(await page.evaluate(() => window.cameraCalls)).toHaveLength(0)
})

test('a manually entered barcode can be saved in Demo without entering My Journal', async ({ page }) => {
  const requests = await mockLookup(page)
  await mockCamera(page, { mode: 'denied' })
  await page.goto('./#/nutrition')
  await button(page, 'Scan').click()
  const sheet = scanner(page)
  await expect(sheet.getByText(/Camera access was denied/)).toBeVisible()
  await sheet.getByLabel('Barcode').fill('0 12345 67890 5')
  await button(sheet, 'Look up barcode').click()
  await expect(sheet.getByRole('heading', { name: 'Synthetic oat drink' })).toBeVisible()
  await button(sheet, 'Add to today’s log').click()
  const meal = page.getByRole('button', { name: /^Synthetic oat drink/ })
  await expect(meal).toBeVisible()
  expect(await requests()).toHaveLength(1)
  await button(page, 'Demo data').click()
  await button(page.getByRole('dialog'), 'Open My Journal').click()
  await expect(meal).toHaveCount(0)
  const personalMeals = await page.evaluate(() => JSON.parse(localStorage.getItem('atlas.os.react.v1')).personal.meals)
  expect(personalMeals).toEqual([])
})

test('closing the scanner releases a camera granted after the sheet was closed', async ({ page }) => {
  const requests = await mockLookup(page)
  await mockCamera(page, { mode: 'pending' })
  await page.goto('./#/nutrition')
  await button(page, 'Scan').click()
  await expect.poll(() => page.evaluate(() => typeof window.allowCamera)).toBe('function')
  await button(scanner(page), 'Close').click()
  await page.evaluate(() => window.allowCamera())
  await expect.poll(() => page.evaluate(() => window.cameraStops)).toBe(1)
  expect(await requests()).toHaveLength(0)
})
