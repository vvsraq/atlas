import { defineConfig, devices } from '@playwright/test'

const origin = 'http://127.0.0.1:4179'
const baseURL = origin + '/atlas/'
const executablePath = process.env.ATLAS_CHROMIUM_PATH

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: {
    ...devices['iPhone 13'],
    browserName: 'chromium',
    baseURL,
    trace: 'retain-on-failure',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort --base /atlas/',
    url: baseURL,
  },
})
