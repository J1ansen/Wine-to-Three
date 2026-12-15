import { test, expect } from '@playwright/test'

test('family story, film and contextual navigation connect the three pages', async ({ page }) => {
  await page.goto('/our-family/')
  await expect(page.locator('.opening')).toContainText('Elle Li')
  await expect(page.locator('.portraits img')).toHaveCount(2)
  const video = page.locator('main video')
  await video.scrollIntoViewIfNeeded()
  await expect(video).toHaveJSProperty('muted', true)
  await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(.1)
  await expect(video).toHaveJSProperty('controls', true)
  await video.evaluate(v => v.pause())
  await expect(video).toHaveJSProperty('paused', true)
  await page.locator('.letter a').click()
  await expect(page).toHaveURL(/\/menu\/$/)
  await page.locator('footer .menu-go').click()
  await expect(page).toHaveURL(/\/visit\/$/)
  await page.locator('footer .footer-name').click()
  await expect(page.locator('#site-title')).toHaveCount(1)
})

test('copy uses the same address as directions, without touching the system clipboard', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text } } })
  })
  await page.goto('/visit/')
  const directions = await page.getByRole('main').getByRole('link', { name: 'Get directions' }).getAttribute('href')
  const copy = page.getByRole('button', { name: 'Copy address' })
  await copy.press('Enter')
  await expect(page.locator('.copy-feedback')).toHaveText('Address copied to clipboard.')
  expect(await page.evaluate(() => window.copied)).toEqual(new URL(directions).searchParams.get('destination'))
})

test('copy permission denied selects the address and offers manual copy', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('Denied') } } })
  })
  await page.goto('/visit/')
  await page.getByRole('button', { name: 'Copy address' }).click()
  await expect(page.locator('.copy-feedback')).toContainText('Address selected')
  expect(await page.evaluate(() => getSelection().toString())).toBe(await page.locator('#street-address').innerText())
})

test('both street angles work with a keyboard and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/visit/')
  for (const width of [320,390,412,768,820,1024,1440]) {
    await page.setViewportSize({ width, height: 790 })
    for (const [name, file] of [['Along the avenue', 'storefront-daylight'], ['Window seats','window-seats'], ['Coffee counter','coffee-counter'], ['Dining room','dining-room'], ['Corner table','corner-table'], ['Front door', 'flushing-ave']]) {
      const button = page.getByRole('button', { name })
      await button.press('Space')
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      const visible = page.locator('#views img[aria-hidden="false"]')
      await expect(visible).toHaveAttribute('src', '/assets/' + file + '.webp')
      await expect(visible).toHaveCSS('transition-duration', '0s')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }
  await expect(page.locator('.drawing .outline')).toHaveCSS('animation-name', 'none')
})

test('the bistro illustration draws as the guide enters the viewport', async ({ page }) => {
  await page.setViewportSize({width: 390,height: 667})
  await page.goto('/visit/')
  await page.locator('.drawing').scrollIntoViewIfNeeded()
  await expect(page.locator('.drawing .outline')).toHaveCSS('animation-name', /draw/)
})

test.describe('progressive enhancement', () => {
  test.use({javaScriptEnabled:false})
  test('address, front door, directions, film and menu remain available', async ({page}) => {
    await page.goto('/visit/')
    await expect(page.locator('.copy')).toBeHidden()
    await expect(page.locator('.angles')).toBeHidden()
    await expect(page.locator('#street-address')).toBeVisible()
    await expect(page.locator('#views img').first()).toHaveCSS('opacity', '1')
    await expect(page.locator('main .button')).toHaveAttribute('href', /google.com\/maps/)
    await page.goto('/our-family/')
    await expect(page.locator('video')).toHaveJSProperty('controls',true)
    await expect(page.locator('.film-play')).toBeHidden()
    await expect(page.locator('.letter a')).toHaveAttribute('href','/menu/')
  })
})

test('the street view is deferred, keeps the front photo on failure and can retry', async ({ page }) => {
  let requests = 0
  await page.route('**/storefront-daylight.webp', route => {
    requests++
    return requests === 1 ? route.abort() : route.continue()
  })
  await page.goto('/visit/')
  expect(requests).toBe(0)
  const street = page.getByRole('button', { name: 'Along the avenue' })
  await street.click()
  await expect(page.locator('.view-feedback')).toHaveText(/unavailable/)
  await expect(page.getByRole('button', { name: 'Front door' })).toHaveAttribute('aria-pressed', 'true')
  await street.click()
  await expect(street).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.view-feedback')).toBeEmpty()
})

test('a slow daylight request cannot lose the theme on immediate navigation', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Escape')
  let release
  const pending = new Promise(resolve => { release = resolve })
  await page.route('**/day-room.webp', async route => {
    await pending
    await route.continue()
  })
  try {
    const request = page.waitForRequest('**/day-room.webp')
    await page.getByRole('radio', { name: 'Daylight' }).press('Space')
    await request
    expect(await page.evaluate(() => localStorage.getItem('wine-to-three-period'))).toBe('day')
    await page.goto('/visit/')
    await expect(page.locator('html')).toHaveAttribute('data-period', 'day')
  } finally {
    release()
  }
})
