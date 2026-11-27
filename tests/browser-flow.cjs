const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const path = require('node:path');
const NodeModule = require('node:module');

const runtimeModules = path.resolve(path.dirname(process.execPath), '..', 'node_modules');
if (existsSync(runtimeModules)) {
  process.env.NODE_PATH = [process.env.NODE_PATH, runtimeModules].filter(Boolean).join(path.delimiter);
  NodeModule._initPaths();
}

const { chromium } = require('playwright');
const installedChrome = process.platform === 'win32'
  ? path.join(process.env.ProgramFiles || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe')
  : '';
const executablePath = process.env.ATLAS_QA_BROWSER || (existsSync(installedChrome) ? installedChrome : undefined);
const origin = process.argv[2] || 'http://127.0.0.1:4173/';
const timeout = 3500;
const expectedPages = {
  home: /^(Good (morning|afternoon|evening)|Home|Today|Welcome)/i,
  nutrition: /^Nutrition$/i,
  steps: /^Steps$/i,
  profile: /^Profile$/i,
  calories: /^Calories$/i,
  alfred: /^Alfred$/i,
  workouts: /^Workouts?$/i,
  progress: /^Progress$/i,
};

function routeUrl(route, demo = false) {
  const url = new URL(origin);
  url.hash = route;
  if (demo) url.searchParams.set('demo', '1');
  return url.href;
}

async function heading(page, route) {
  const title = page.locator('main h1').first();
  await title.waitFor({ timeout });
  assert.match((await title.textContent()).trim(), expectedPages[route]);
}

async function go(page, route, demo = false) {
  await page.goto(routeUrl(route, demo));
  await heading(page, route);
}

async function clickAction(page, action, suffix = '') {
  await page.locator('[data-action="' + action + '"]' + suffix).first().click({ timeout });
}

async function fill(form, name, value) {
  await form.locator('[name="' + name + '"]').fill(String(value), { timeout });
}

async function submit(form) {
  await form.locator('[type=submit]').last().click({ timeout });
}

async function waitText(locator, text) {
  await locator.getByText(text, { exact: false }).first().waitFor({ timeout });
}

function sheet(page, name) {
  return page.locator('#sheet form[data-form="' + name + '"]');
}

async function assertNoHorizontalOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert.ok(dimensions.content <= dimensions.viewport + 1, JSON.stringify(dimensions));
}

const cases = {
  async 'Local HTTP service exposes the app and gates the Alfred endpoint'() {
    const status = await fetch(new URL('/healthz', origin));
    assert.equal(status.status, 200);
    assert.equal((await status.json()).ok, true);
    const dashboard = await fetch(new URL('/', origin));
    assert.equal(dashboard.status, 200);
    assert.match(dashboard.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
    const endpoint = await fetch(new URL('/api/alfred', origin), { method: 'POST' });
    assert.equal(endpoint.status, 403);
  },

  async 'All reference pages load on a 390px mobile viewport'(page) {
    for (const route of Object.keys(expectedPages)) {
      await go(page, route, true);
      await assertNoHorizontalOverflow(page);
    }
  },

  async 'Main tabs, Home details, back navigation and dates work'(page) {
    await go(page, 'home', true);
    for (const route of ['workouts', 'nutrition', 'progress', 'alfred', 'home']) {
      await page.locator('#tab-bar [data-route="' + route + '"]').click({ timeout });
      await heading(page, route);
    }
    await clickAction(page, 'route', '[data-route=steps]');
    await heading(page, 'steps');
    await clickAction(page, 'back');
    await heading(page, 'home');
    await clickAction(page, 'route', '[data-route=calories]');
    await heading(page, 'calories');
    const original = await page.locator('main').textContent();
    await clickAction(page, 'shift-day', '[data-offset="-1"]');
    assert.notEqual(await page.locator('main').textContent(), original);
    await clickAction(page, 'shift-day', '[data-offset="1"]');
    assert.equal(await page.locator('main').textContent(), original);
  },

  async 'Meal logging rolls up to Nutrition, Calories and Home and reloads'(page) {
    await go(page, 'nutrition');
    await clickAction(page, 'add-meal');
    const form = sheet(page, 'meal');
    await fill(form, 'name', 'QA Oat Bowl');
    await fill(form, 'calories', 431);
    await fill(form, 'protein', 25);
    await fill(form, 'carbs', 55);
    await fill(form, 'fat', 12);
    await submit(form);
    await waitText(page.locator('main'), 'QA Oat Bowl');
    await page.reload();
    await waitText(page.locator('main'), 'QA Oat Bowl');
    await go(page, 'calories');
    await waitText(page.locator('main'), '431');
    await go(page, 'home');
    await waitText(page.locator('main'), '431');
  },

  async 'Custom food search loads its serving values into a meal'(page) {
    await go(page, 'profile');
    await clickAction(page, 'profile-setting', '[data-setting=nutrition]');
    await clickAction(page, 'new-food');
    const food = sheet(page, 'food');
    for (const [name, value] of Object.entries({
      name: 'QA Pantry Oats', calories: 160, protein: 5, carbs: 28, fat: 3,
    })) await fill(food, name, value);
    await submit(food);
    await go(page, 'profile');
    await clickAction(page, 'profile-setting', '[data-setting=nutrition]');
    await page.locator('[data-input=food-search]').fill('qa pantry', { timeout });
    await clickAction(page, 'use-food');
    const meal = sheet(page, 'meal');
    assert.equal(await meal.locator('[name=calories]').inputValue(), '160');
    await fill(meal, 'servings', 2);
    await submit(meal);
    await go(page, 'nutrition');
    await waitText(page.locator('main'), 'QA Pantry Oats');
    await waitText(page.locator('main'), '320 kcal');
  },

  async 'Activity entry persists and updates both Steps and Home'(page) {
    await go(page, 'steps');
    await clickAction(page, 'log-activity');
    const form = sheet(page, 'activity');
    await fill(form, 'steps', 1234);
    await submit(form);
    await waitText(page.locator('main'), '1,234');
    await page.reload();
    await waitText(page.locator('main'), '1,234');
    await go(page, 'home');
    await waitText(page.locator('main'), '1,234');
  },

  async 'Activity rejects a negative step count without losing form data'(page) {
    await go(page, 'steps');
    await clickAction(page, 'log-activity');
    const form = sheet(page, 'activity');
    await fill(form, 'steps', -12);
    await submit(form);
    assert.equal(await form.isVisible(), true);
    assert.equal(await form.locator('[name=steps]').inputValue(), '-12');
    assert.equal(await form.locator('[name=steps]').evaluate(input => input.validity.valid), false);
    await fill(form, 'steps', 25);
    await submit(form);
    await waitText(page.locator('main'), '25');
  },

  async 'Goal changes propagate across Profile and Steps'(page) {
    await go(page, 'profile');
    await clickAction(page, 'edit-goals');
    const form = sheet(page, 'goals');
    await fill(form, 'steps', 8123);
    await submit(form);
    await waitText(page.locator('main'), '8,123');
    await go(page, 'steps');
    await waitText(page.locator('main'), '8,123');
  },

  async 'Daily checklist changes persist across reload'(page) {
    await go(page, 'home');
    const checklist = page.locator('[data-action=toggle-daily][data-key=water], [data-action=toggle-daily][data-key=hydration]');
    assert.equal(await checklist.getAttribute('aria-pressed'), 'false');
    await checklist.click({ timeout });
    assert.equal(await checklist.getAttribute('aria-pressed'), 'true');
    await page.reload();
    assert.equal(await checklist.getAttribute('aria-pressed'), 'true');
  },

  async 'The 90-day chart fits mobile and responds to point selections'(page) {
    await go(page, 'progress', true);
    await clickAction(page, 'chart-range', '[data-value="90"]');
    const points = page.locator('[data-action=chart-point]');
    assert.equal(await points.count(), 90);
    await assertNoHorizontalOverflow(page);
    await points.nth(87).click({ timeout });
    assert.equal(await points.nth(87).getAttribute('aria-pressed'), 'true');
  },

  async 'Workout sets and rest resume, then feed history and records'(page) {
    await go(page, 'home');
    await clickAction(page, 'start-workout');
    await heading(page, 'workouts');
    await clickAction(page, 'log-set');
    const set = sheet(page, 'set');
    await fill(set, 'weight', 77);
    await fill(set, 'reps', 9);
    await fill(set, 'rir', 2);
    await submit(set);
    await clickAction(page, 'start-rest');
    const rest = sheet(page, 'rest');
    await fill(rest, 'seconds', 60);
    await submit(rest);
    await page.reload();
    await heading(page, 'workouts');
    await page.getByRole('timer').waitFor({ timeout });
    await waitText(page.locator('main'), /77 lb\s*[×x]\s*9/);
    await clickAction(page, 'finish-workout');
    await page.locator('[data-action=view-workout]').waitFor({ timeout });
    await waitText(page.locator('main'), 'Personal records');
    await clickAction(page, 'view-workout');
    await waitText(page.locator('main'), /77 lb\s*[×x]\s*9/);
  },

  async 'Recovery and hydration can be entered from Home'(page) {
    await go(page, 'home');
    await clickAction(page, 'edit-daily', '[data-field=sleep]');
    const recovery = sheet(page, 'recovery');
    await fill(recovery, 'sleep', 7.75);
    await recovery.locator('[name=restDay]').check({ timeout });
    await submit(recovery);
    await clickAction(page, 'edit-daily', '[data-field=hydration]');
    const water = sheet(page, 'water');
    await fill(water, 'water', 47);
    await submit(water);
    await go(page, 'progress');
    await waitText(page.locator('main'), '7.75 hr average sleep');
    await waitText(page.locator('main'), '1 recorded rest days');
    await page.locator('[data-change=chart-metric]').selectOption('water', { timeout });
    await waitText(page.locator('main'), '47 fl oz');
  },

  async 'Unsupported HealthKit presents manual tracking actions'(page) {
    await go(page, 'profile');
    await clickAction(page, 'profile-setting', '[data-setting=health]');
    await waitText(page.locator('#sheet'), 'Apple Health sync is available through the iOS app');
    await clickAction(page, 'log-recovery');
    await sheet(page, 'recovery').waitFor({ timeout });
  },

  async 'Alfred can answer offline and preserves chat after reload'(page, context) {
    await go(page, 'alfred');
    const composer = page.locator('form[data-form=alfred]');
    await context.setOffline(true);
    const question = 'Summarize my progress this week';
    await fill(composer, 'question', question);
    await submit(composer);
    await waitText(page.locator('main'), question);
    await page.locator('.alfred-message-assistant').waitFor({ timeout });
    await context.setOffline(false);
    await page.reload();
    await waitText(page.locator('main'), question);
    await clickAction(page, 'alfred-chat');
    await page.locator('.alfred-message-assistant').waitFor({ timeout });
  },

  async 'A clean account does not inherit preview data'(page) {
    await go(page, 'nutrition', true);
    await waitText(page.locator('main'), '1,900');
    await go(page, 'nutrition');
    await waitText(page.locator('main'), /no meals logged/i);
    assert.equal(await page.locator('main').getByText('1,900', { exact: false }).count(), 0);
  },
};

async function run() {
  const browser = await chromium.launch({ executablePath });
  const results = [];
  try {
    for (const [name, test] of Object.entries(cases)) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        deviceScaleFactor: 1,
        hasTouch: true,
        locale: 'en-US',
        timezoneId: 'America/New_York',
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      let error;
      try {
        await test(page, context);
        assert.deepEqual(errors, []);
      } catch (caught) {
        error = caught.message;
        if (errors.length) error += '\nPage errors: ' + errors.join('; ');
      } finally {
        await context.close();
      }
      results.push({ name, error });
      console.log(error ? 'FAIL ' + name + '\n' + error : 'PASS ' + name);
    }
  } finally {
    await browser.close();
  }
  const passed = results.filter(result => !result.error).length;
  console.log(passed + '/' + results.length + ' browser flows passed.');
  process.exitCode = passed === results.length ? 0 : 1;
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
