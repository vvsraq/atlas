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
    // Safari's engine at iPhone 13 size. It cannot emulate the iOS keyboard or Home Screen install.
    { name: 'webkit-iphone-13', use: { ...devices['iPhone 13'], browserName: 'webkit' } },
    // Reduce Motion on, in both engines, for the flows that animate.
    {
      name: 'chromium-reduced-motion',
      testMatch: /(motion|interface|release|navbar|diary|nutrition26|v3|tracked)\.spec\.mjs/,
      use: { browserName: 'chromium', reducedMotion: 'reduce', launchOptions: executablePath ? { executablePath } : undefined },
    },
    {
      name: 'webkit-reduced-motion',
      testMatch: /(motion|interface|release|navbar|diary|nutrition26|v3|tracked)\.spec\.mjs/,
      use: { ...devices['iPhone 13'], browserName: 'webkit', reducedMotion: 'reduce' },
    },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort --base /atlas/',
    url: baseURL,
  },
})
