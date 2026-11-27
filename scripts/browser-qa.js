import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const screens = {
  home: /^Good (morning|afternoon|evening)\b/i,
  nutrition: /^Nutrition$/i,
  steps: /^Steps$/i,
  profile: /^Profile$/i,
  calories: /^Calories$/i,
  alfred: /^Alfred$/i,
};
const viewport = { width: 390, height: 844 };
const baseUrl = process.argv[2] || 'http://127.0.0.1:4173/';
const outputDir = path.resolve(
  process.argv[3] || path.join(import.meta.dirname, '..', 'artifacts', 'visual-qa', 'captures'),
);

async function describeLayout(page) {
  return page.evaluate(() => {
    const landmarks = [
      '#device-status',
      '#header',
      '#tab-bar',
      'main h1',
      '.week-picker',
      'main .card',
      'main .ring',
      '.alfred-emblem',
    ];
    return Array.from(document.querySelectorAll(landmarks.join(',')), (element) => {
      const box = element.getBoundingClientRect();
      const bounds = Object.fromEntries(['x', 'y', 'width', 'height'].map((key) => [
        key,
        Math.round(box[key] * 10) / 10,
      ]));
      return {
        element: element.id || String(element.className) || element.tagName,
        ...bounds,
      };
    }).filter(({ width, height }) => width > 0 && height > 0);
  });
}

async function captureScreens() {
  const browser = await chromium.launch({
    executablePath: process.env.ATLAS_QA_BROWSER || undefined,
    args: ['--disable-lcd-text'],
  });
  const report = { viewport, browserVersion: browser.version(), screens: [] };
  const errors = [];

  try {
    await mkdir(outputDir, { recursive: true });
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      hasTouch: true,
      isMobile: true,
      locale: 'en-US',
      timezoneId: 'America/New_York',
      colorScheme: 'dark',
      reducedMotion: 'reduce',
    });

    for (const [screen, expectedHeading] of Object.entries(screens)) {
      const page = await context.newPage();
      const screenErrors = [];
      page.on('pageerror', (error) => screenErrors.push(error.message));
      const url = new URL(baseUrl);
      url.searchParams.set('demo', '1');
      url.searchParams.set('capture', '1');
      url.hash = screen;

      try {
        const response = await page.goto(url.href, { waitUntil: 'load', timeout: 15000 });
        if (!response?.ok()) {
          throw new Error(`Atlas returned HTTP ${response?.status() ?? 'unknown'}.`);
        }
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        }));
        const main = page.locator('main').first();
        await main.waitFor({ state: 'visible', timeout: 8000 });
        const heading = await main.locator('h1, h2').first().textContent({ timeout: 3000 })
          .catch(() => null);
        if (!expectedHeading.test(heading || '')) {
          screenErrors.push(`Expected the ${screen} screen heading, received ${heading || 'none'}.`);
        }
        const renderedWidth = await page.evaluate(() => window.innerWidth);
        if (renderedWidth !== viewport.width) {
          screenErrors.push(`Rendered viewport width is ${renderedWidth}px instead of ${viewport.width}px.`);
        }
        const screenshot = path.join(outputDir, `${screen}.png`);
        await page.screenshot({ path: screenshot, animations: 'disabled' });
        const layout = await describeLayout(page);
        report.screens.push({
          screen, heading, renderedWidth, screenshot, layout, errors: screenErrors,
        });
      } catch (error) {
        screenErrors.push(error.message);
        report.screens.push({ screen, errors: screenErrors });
      } finally {
        await page.close();
      }
      errors.push(...screenErrors.map((error) => `${screen}: ${error}`));
    }
  } finally {
    await browser.close();
  }

  await writeFile(path.join(outputDir, 'capture-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Captured ${report.screens.length} screens in ${outputDir}.`);
}

captureScreens().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
