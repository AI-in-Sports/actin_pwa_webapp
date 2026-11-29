import { expect, test } from '@playwright/test'
import { completeStatus, me, tokenFor } from '../support/api'
import * as data from '../support/data'
import { closeRedis } from '../support/otp'
import { expectBottomDrawer, fa, passWelcome, registerUi, sheet, storedToken, themeInput, toast } from '../support/ui'

/**
 * A new member, end to end on the real API: registration by OTP, then the profile.
 *   1. Phone -> code -> /home. A new phone becomes a member account.
 *   2. Name and gender open at once, in a bottom drawer that cannot be dismissed.
 *   3. "تکمیل پروفایل" on home opens the 6-step body profile in a bottom drawer.
 * Each step is checked against GET /profile/complete_status (0 -> 1 -> 2).
 */

const IDENTITY = 'تکمیل پروفایل'
const step = (n: number) => `مرحله ${n} از 6`

test.afterAll(closeRedis)

test('a new member registers with OTP and completes the profile in bottom drawers', async ({ page }) => {
  const phone = data.phone()

  await test.step('registration: welcome, phone, the code from SMS', async () => {
    await passWelcome(page)
    await registerUi(page, phone)
  })

  const token = (await storedToken(page))!
  expect(token).toBeTruthy()
  expect((await me(token)).phone).toBe(phone)
  expect(await completeStatus(token)).toEqual({ complete: 0 })

  await test.step('name and gender open in a bottom drawer right after registration', async () => {
    const panel = await expectBottomDrawer(page, IDENTITY)
    await expect(panel.getByRole('heading', { name: 'مشخصات فردی' })).toBeVisible()
    // Required before anything else: no close button, and the backdrop does not close it.
    await expect(panel.getByText('close', { exact: true })).toHaveCount(0)
    await page.mouse.click(10, 10)
    await expectBottomDrawer(page, IDENTITY)
  })

  await test.step('the identity form checks the name', async () => {
    const panel = sheet(page, IDENTITY)
    await themeInput(panel, 'نام').fill('x1')
    await themeInput(panel, 'نام خانوادگی').fill('احمدی')
    await panel.getByRole('button', { name: 'بعدی' }).click()
    await expect(toast(page, 'لطفا نام و نام خانوادگی معتبر وارد کنید!')).toBeVisible()
    expect(await completeStatus(token)).toEqual({ complete: 0 })
  })

  await test.step('saving name and gender closes the drawer', async () => {
    const panel = sheet(page, IDENTITY)
    await themeInput(panel, 'نام').fill('سارا')
    await panel.locator('select').selectOption({ label: 'زن' })
    await panel.getByRole('button', { name: 'بعدی' }).click()

    await page.waitForURL('**/home?res=saved')
    await expect(toast(page, 'اطلاعات شما با موفقیت ذخیره شد!')).toBeVisible()
    await expect(sheet(page, IDENTITY)).toHaveCount(0)

    expect(await me(token)).toMatchObject({ first_name: 'سارا', last_name: 'احمدی' })
    expect(String((await me(token)).gender)).toBe('1')
    expect(await completeStatus(token)).toEqual({ complete: 1 })
    await expect(page.getByText('سارا احمدی')).toBeVisible()
  })

  await test.step('"تکمیل پروفایل" on home opens the body profile in a bottom drawer', async () => {
    await expect(page.getByText(`${fa(6)} مرحله دیگر تا تکمیل پروفایل`)).toBeVisible()
    await page.getByRole('button', { name: 'تکمیل پروفایل' }).click()
    const panel = await expectBottomDrawer(page, step(1))

    // This one can be closed and opened again.
    await panel.getByText('close', { exact: true }).click()
    await expect(sheet(page, step(1))).toHaveCount(0)
    await page.getByRole('button', { name: 'تکمیل پروفایل' }).click()
    await expectBottomDrawer(page, step(1))
  })

  await test.step('step 1: birthday', async () => {
    const panel = sheet(page, step(1))
    await expect(panel.getByText('تاریخ تولد؟')).toBeVisible()
    await panel.getByRole('button', { name: 'بعدی' }).click()
  })

  await test.step('steps 2 and 3: height and weight, and back keeps what was typed', async () => {
    let panel = await expectBottomDrawer(page, step(2))
    await expect(panel.getByText('قد به سانتی‌متر؟')).toBeVisible()
    await themeInput(panel, 'قد').fill('172')
    await panel.getByRole('button', { name: 'بعدی' }).click()

    panel = await expectBottomDrawer(page, step(3))
    await expect(panel.getByText('وزن به کیلوگرم؟')).toBeVisible()
    await panel.getByRole('button', { name: 'قبلی' }).click()

    panel = await expectBottomDrawer(page, step(2))
    await expect(themeInput(panel, 'قد')).toHaveValue('172')
    await panel.getByRole('button', { name: 'بعدی' }).click()

    panel = await expectBottomDrawer(page, step(3))
    await themeInput(panel, 'وزن').fill('68')
    await panel.getByRole('button', { name: 'بعدی' }).click()
  })

  await test.step('steps 4 to 6: soles, where and when to exercise', async () => {
    let panel = await expectBottomDrawer(page, step(4))
    await panel.getByText('کف پای صاف دارم.').click()
    await panel.getByRole('button', { name: 'بعدی' }).click()

    panel = await expectBottomDrawer(page, step(5))
    await panel.getByText('منزل', { exact: true }).click()
    await panel.getByRole('button', { name: 'بعدی' }).click()

    panel = await expectBottomDrawer(page, step(6))
    await panel.getByText('دوشنبه', { exact: true }).click()
    await panel.getByText('چهارشنبه', { exact: true }).click()
    const reloaded = page.waitForEvent('load')
    await panel.getByRole('button', { name: 'بعدی' }).click()
    await reloaded
  })

  await test.step('the profile is complete: saved on the API and shown on home', async () => {
    const status = await completeStatus(token)
    expect(status.complete).toBe(2)
    expect(status.info).toMatchObject({ height: 172, weight: 68, soles_status: 'FLAT' })
    expect(status.info!.birthday).toBeTruthy()
    expect(status.info!.exercise_place).toEqual(expect.arrayContaining(['GYM', 'HOME']))
    expect(status.info!.exercise_days).toEqual(expect.arrayContaining(['SATURDAY', 'MONDAY', 'WEDNESDAY']))

    await expect(page.getByText('مرحله دیگر تا تکمیل پروفایل')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'تکمیل پروفایل' })).toHaveCount(0)
    await expect(page.getByText(fa(172))).toBeVisible()
    await expect(page.getByText(fa(68))).toBeVisible()
    // No drawer opens on its own any more (closed sheets stay in the DOM at opacity 0).
    await expect(sheet(page, IDENTITY)).toHaveCount(0)
    await expect(sheet(page, /^\s*مرحله/)).toHaveCount(0)
  })
})

test('a member with a name signs in without the identity drawer', async ({ page }) => {
  const phone = data.phone()
  // Registered and named elsewhere (the API, as another device would).
  const token = await tokenFor(phone)
  const res = await fetch(`${process.env.E2E_API_URL ?? 'http://localhost:8080'}/profile/update/identity`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ first_name: 'علی', last_name: 'رضایی', gender: '0' }),
  })
  expect(res.ok).toBe(true)
  expect(await completeStatus(token)).toEqual({ complete: 1 })

  await passWelcome(page)
  await registerUi(page, phone)
  await expect(page.getByText('علی رضایی')).toBeVisible()
  await expect(sheet(page, IDENTITY)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'تکمیل پروفایل' })).toBeVisible()
})
