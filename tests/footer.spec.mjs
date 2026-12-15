import { test, expect } from '@playwright/test'

test('the shared footer links to the menu, other pages, events, directions and page top', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#closing')
  const footer = page.getByRole('contentinfo')
  const nav = footer.getByRole('navigation', { name: 'Footer' })
  await footer.getByRole('link', { name: 'View the menu' }).click()
  await expect(page).toHaveURL(/\/menu\/$/)
  for (const [label, path] of [['Our Family', '/our-family/'], ['Visit', '/visit/'], ['Events', '/events/']]) {
    const href = await footer.getByRole('link', { name: 'Get directions' }).getAttribute('href')
    expect(new URL(href).searchParams.get('destination')).toBe('1043 Flushing Ave, Brooklyn, NY')
    await nav.getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(path)
  }
  await expect(page.locator('#events')).toBeInViewport()
  await footer.getByRole('link', { name: 'Back to top' }).click()
  await expect(page.getByRole('banner')).toBeInViewport()
})
