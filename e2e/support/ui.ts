import { expect, type Locator, type Page } from '@playwright/test'
import { readOtp } from './otp'

const PERSIAN = '۰۱۲۳۴۵۶۷۸۹'
/** Digits as the app prints them. */
export const fa = (s: string | number) => String(s).replace(/\d/g, (d) => PERSIAN[Number(d)]!)

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The layer's ThemeInput draws its placeholder as a sibling <label> without `for`,
 * so it is not an accessible name. Find the input by that label text.
 */
export const themeInput = (scope: Page | Locator, label: string) => {
  const page = 'goto' in scope ? scope : scope.page()
  return scope
    .locator('div.relative', { has: page.locator(':scope > label', { hasText: new RegExp(`^\\s*${escape(label)}\\s*$`) }) })
    .locator('input')
}

/** A toast from vue3-toastify. */
export const toast = (page: Page, text: string | RegExp) => page.locator('.Toastify').getByText(text)

/**
 * The layer's ThemeBottomSheet with this header title. Closed sheets stay in the DOM
 * (hidden with opacity and z-index), so this finds the open one.
 */
export const sheet = (page: Page, title: string | RegExp) =>
  page.locator('section.fixed', {
    has: page.locator(':scope > div > div > p', { hasText: typeof title === 'string' ? new RegExp(`^\\s*${escape(title)}\\s*$`) : title }),
  })

/**
 * Checks that the sheet is open as a bottom drawer: on top, its panel resting on the
 * bottom edge of the screen once the slide-up animation ends, shorter than the screen
 * (so not the full-screen variant) and with rounded top corners. Returns the panel.
 */
export async function expectBottomDrawer(page: Page, title: string | RegExp) {
  const box = sheet(page, title)
  await expect(box).toHaveCSS('opacity', '1')
  await expect(box).toHaveCSS('position', 'fixed')

  const panel = box.locator(':scope > div')
  const viewport = page.viewportSize()!
  await expect.poll(async () => {
    const r = await panel.boundingBox()
    return r ? Math.round(r.y + r.height) : -1
  }, { message: 'the drawer rests on the bottom edge' }).toBe(viewport.height)

  const r = (await panel.boundingBox())!
  expect(r.y, 'the drawer leaves the top of the screen visible').toBeGreaterThan(0)
  expect(r.height).toBeLessThan(viewport.height)
  await expect(panel).not.toHaveCSS('border-top-left-radius', '0px')
  await expect(panel).not.toHaveCSS('border-top-right-radius', '0px')
  await expect(panel).toHaveCSS('border-bottom-left-radius', '0px')
  return panel
}

/** First visit: the welcome page, then "شروع" leads to the phone page. */
export async function passWelcome(page: Page) {
  await page.goto('/')
  await page.waitForURL('**/welcome')
  await page.getByRole('button', { name: 'شروع' }).click()
  await page.waitForURL((url) => url.pathname === '/')
}

/**
 * Phone page -> "ورود" -> /otp, reading the code from Redis; returns once on /home.
 * The page leaves with location.replace as soon as /otp/send answers, so the session
 * id is taken from what the app stored rather than from the response body.
 */
export async function registerUi(page: Page, phone: string) {
  await page.locator('input[type="tel"]').fill(phone)
  await page.getByRole('button', { name: 'ورود' }).click()
  await page.waitForURL('**/otp')

  const sessionId = await page.evaluate(() => localStorage.getItem('loginSession'))
  const code = await readOtp(phone, sessionId ?? undefined)
  await page.locator('.inputVerificationCode input').first().click()
  await page.keyboard.type(code)
  await page.getByRole('button', { name: 'ورود' }).click()
  await page.waitForURL('**/home**')
}

/** The auth store the layer persists in localStorage under "auth". */
export const storedToken = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('auth') ?? '{}').token as string | null)
