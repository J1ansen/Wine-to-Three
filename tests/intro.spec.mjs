import { expect, test } from '@playwright/test'

test('the first visit opens directly on the evening menu and visit links', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.hero-links a').first()).toHaveAttribute('href', '/menu/')
  await expect(page.locator('.hero-links a').last()).toHaveAttribute('href', '/visit/')
  await expect(page.locator('.ink path').first()).toHaveCSS('animation-name', 'pen')
  await page.locator('.mood label').first().click()
  await expect(page.locator('html')).toHaveAttribute('data-period', 'day')
  await expect(page.locator('.ink path')).toHaveCount(2)
})

test('the underline remains visible without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.ink')).toBeVisible()
  await expect(page.locator('.ink path').first()).toHaveCSS('animation-name', 'none')
})

test('old homepage bookmarks redirect and preserve query strings', async ({ page }) => {
  await page.goto('/?lang=en#menu')
  await expect(page).toHaveURL(/\/menu\/\?lang=en$/)
  await expect(page.locator('#home-intro')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Open menu PDF', exact: true })).toBeVisible()
})
