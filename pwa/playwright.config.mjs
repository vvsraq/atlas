import { defineConfig, devices } from '@playwright/test'

const origin = 'http://127.0.0.1:4179'
const baseURL = origin + '/atlas/'
const executablePath = process.env.ATLAS_CHROMIUM_PATH

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices['iPhone 13'],
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: executablePath ? { executablePath } : undefined } },
    { name: 'webkit-iphone-13', use: { browserName: 'webkit', ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort --base /atlas/',
    url: baseURL,
  },
})
