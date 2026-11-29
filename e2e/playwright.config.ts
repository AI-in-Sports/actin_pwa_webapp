import { defineConfig, devices } from '@playwright/test'
import { APP_URL } from './support/env'

/**
 * Member app end-to-end tests. They need a running stack (API with MOCK_OTP=true,
 * Postgres, Redis, and the built app); see README.md. The app is phone-first, so
 * tests run on phones: Chrome on a Pixel 7 and Safari (WebKit) on an iPhone 13. Its service worker is blocked so every run loads
 * the build under test.
 */
export default defineConfig({
  testDir: './tests',
  globalSetup: './support/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }], ['github']] : [['list']],
  use: {
    baseURL: APP_URL,
    locale: 'fa-IR',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Only for machines with a preinstalled browser of another build.
    launchOptions: process.env.E2E_CHROMIUM ? { executablePath: process.env.E2E_CHROMIUM } : {},
  },
  // Every test runs on both phones: users reported the bottom drawer failing in Safari.
  projects: [
    { name: 'android-chrome', use: { ...devices['Pixel 7'] } },
    // WebKit ignores launchOptions.executablePath set for Chromium above.
    { name: 'iphone-safari', use: { ...devices['iPhone 13'], launchOptions: {} } },
  ],
})
