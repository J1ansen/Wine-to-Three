import { test, expect } from '@playwright/test'

test('the desktop and mobile layouts keep the main navigation and media usable', async ({ page }) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.locator('#home-intro')).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect.poll(() => page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement
      return scrollWidth <= clientWidth
    })).toBe(true)
    for (const target of ['Menu', 'Our Family', 'Events', 'Visit']) {
      await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: target })).toBeVisible()
    }
  }
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const [label, route] of [['Menu', '/menu/'], ['Our Family', '/our-family/'], ['Visit', '/visit/']]) {
    const link = nav.getByRole('link', { name: label, exact: true })
    await link.click()
    await expect(page).toHaveURL(url => url.pathname === route)
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('#home-intro')).toHaveCount(0)
  }
  await expect(page.getByRole('main').getByRole('link', { name: 'Get directions' })).toHaveAttribute('href', /1043%20Flushing%20Ave/)
})

test('day and evening remain selectable with reduced motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const header = page.getByRole('banner')
  await header.getByRole('radio', { name: 'Daylight', exact: true }).press('Space')
  const lightBackground = await page.locator('html').evaluate(element => getComputedStyle(element).backgroundColor)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A table for the whole day.')
  await header.getByRole('radio', { name: 'Evening', exact: true }).press('Space')
  await expect(page.locator('html')).toHaveAttribute('data-period', 'evening')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stay a little longer.')
  const darkBackground = await page.locator('html').evaluate(element => getComputedStyle(element).backgroundColor)
  expect(darkBackground).not.toBe(lightBackground)
  await expect(page.locator('.hero-room .evening-photo')).toHaveCSS('opacity', '1')
  await expect(page.locator('.hero-room .evening-photo')).toHaveCSS('transition-duration', '0s')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-period', 'evening')
  await header.getByRole('radio', { name: 'Daylight', exact: true }).press('Space')
  await expect(page.locator('html')).toHaveAttribute('data-period', 'day')
  await expect(page.locator('.hero-room .evening-photo')).toHaveCSS('opacity', '0')
})

test('the scroll enhancement and new restaurant film work in the static build', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 500 })
  await page.goto('/our-family/')
  const story = page.locator('.story-copy')
  await expect(story).toHaveAttribute('data-reveal-pending', '')
  await story.scrollIntoViewIfNeeded()
  await expect(story).toHaveClass(/has-entered/)
  const video = page.locator('video')
  await video.evaluate(async (element) => {
    element.muted = true
    await element.play()
  })
  await expect.poll(() => video.evaluate((element) => element.currentTime)).toBeGreaterThan(0.1)
  const duration = await video.evaluate((element) => {
    element.pause()
    return element.duration
  })
  expect(duration).toBeCloseTo(40.05, 1)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the homepage still shows evening photos, menu, and directions', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#home-intro')).toBeHidden()
    await expect(page.locator('.hero-room .evening-photo')).toBeVisible()
    await expect(page.locator('.mood')).toBeHidden()
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Menu' }).click()
    await expect(page.getByText('Beef Noodle Soup', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open menu PDF', exact: true })).toBeVisible()
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Visit' }).click()
    await expect(page.getByRole('main').getByRole('link', { name: 'Get directions' })).toBeVisible()
  })
})

test('the menu shows the restaurant sheet and offers the original PDF', async ({ page }) => {
  await page.goto('/menu/')
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible()
  await expect(page.locator('.menu-sheet img')).toBeVisible()
  const pdf = page.getByRole('link', { name: 'Open menu PDF', exact: true })
  await expect(pdf).toHaveAttribute('href', '/assets/wine-to-three-menu.pdf')
  await expect(page.getByRole('link', { name: 'Download PDF' })).toHaveAttribute('download', '')
  expect(await pdf.evaluate(async link => {
    const response = await fetch(link.href)
    return response.ok && response.headers.get('content-type').includes('application/pdf')
  })).toBe(true)
})

test('the custom pointer responds to links on mouse devices', async ({ page }) => {
  await page.goto('/visit/')
  for (const mode of ['day', 'evening']) {
    await page.locator('.mood label').filter({ has: page.locator('#' + mode) }).click()
    await expect(page.locator('body')).toHaveCSS('cursor', new RegExp('arrow-' + mode + '[.]svg'))
  }
  const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Menu' })
  await link.hover()
  await expect(link).toHaveCSS('cursor', 'pointer')
  await page.getByRole('navigation', { name: 'Main' }).getByText('Events').click()
  await expect(page).toHaveURL(/\/events\/$/)
  await expect(page.locator('#events')).toBeInViewport()
  await expect(page.locator('#home-intro')).toBeHidden()
  await expect(page.locator('#find-us a[href="/visit/"]')).toBeVisible()
})

test('homepage lettering stays readable and the menu retains its original type', async ({ page }) => {
  await page.goto('/#kitchen')
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    for (const name of ['From the kitchen.']) {
      const heading = page.getByRole('heading', { name, exact: true })
      await expect(heading.locator('svg').first()).toBeVisible()
      expect(await heading.evaluate(h => h.scrollWidth <= h.clientWidth + 1)).toBe(true)
    }
  }
  await page.goto('/menu/')
  await expect(page.locator('#menu-title svg')).toHaveCount(0)
})

test('Evening opens by default, dinner photos wrap and Daylight persists', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-period', 'evening')
  const photo = page.locator('#supper-photos img[aria-hidden="false"]')
  await expect(photo).toHaveAttribute('src', '/assets/night-supper.webp')
  await page.getByRole('button', { name: 'Previous photo' }).click()
  await expect(photo).toHaveAttribute('src', '/assets/night-overhead.webp')
  await page.getByRole('button', { name: 'Next photo' }).click()
  await expect(photo).toHaveAttribute('src', '/assets/night-supper.webp')
  await page.getByRole('radio', { name: 'Daylight' }).press('Space')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-period', 'day')
  await expect(page.locator('.supper-controls')).toBeHidden()
  await expect(page.locator('h1')).toHaveText('A table for the whole day.')
})

test('Daylight and Evening keep independent photo selections', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press('Escape')
  const next = page.getByRole('button', { name: 'Next photo' })
  await next.click()
  await page.getByRole('radio', { name: 'Daylight' }).press('Space')
  const day = page.locator('#daylight-photos img[aria-hidden="false"]')
  await expect(day).toBeVisible()
  for (const file of ['day-room', 'day-table', 'storefront-daylight']) {
    await expect(day).toHaveAttribute('src', '/assets/' + file + '.webp')
    await next.click()
  }
  await expect(day).toHaveAttribute('src', '/assets/day-room.webp')
  await page.getByRole('button', { name: 'Previous photo' }).click()
  await page.getByRole('radio', { name: 'Evening' }).press('Space')
  await expect(page.locator('#supper-photos img[aria-hidden="false"]')).toHaveAttribute('src', '/assets/night-dumplings.webp')
  await page.getByRole('radio', { name: 'Daylight' }).press('Space')
  await expect(day).toHaveAttribute('src', '/assets/storefront-daylight.webp')
})

test('Events plays muted in a 3:1 layout and stacks on mobile', async ({ page }) => {
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/events/')
    const video = page.locator('#events video')
    await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(0.1)
    await expect(video).toHaveJSProperty('muted', true)
    await expect(video).toHaveJSProperty('controls', true)
    await expect(video).toHaveJSProperty('loop', true)
    const rect = await video.boundingBox()
    expect(rect.width).toBe(width > 940 ? width * .75 : width)
    expect(rect.width / rect.height).toBeCloseTo(16/9, 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toEqual(width)
  }
})

test('reduced motion keeps video paused and the contact form validates before email handoff', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/events/#contact')
  const form = page.locator('#contact form')
  await expect(form).toBeVisible()
  await expect(form).toHaveAttribute('data-email', 'winetothree.brooklyn@gmail.com')
  await form.locator('button').click()
  await expect(form.locator('input[type=email]')).toBeFocused()
  await form.locator('input[type=email]').fill('guest@example.org')
  await form.locator('textarea').fill('   ')
  await form.locator('button').click()
  expect(await form.locator('textarea').evaluate(e=>e.validity.customError)).toBe(true)
  await page.locator('video').scrollIntoViewIfNeeded()
  await expect(page.locator('video')).toHaveJSProperty('paused',true)
})

test('visit information and map match the bistro', async ({page}) => {
  await page.goto('/#find-us')
  await expect(page).toHaveURL(/\/visit\/$/)
  await expect(page.locator('.hours dd')).toHaveText(['Closed','11 AM – 10 PM','11 AM – 11 PM','11 AM – 10 PM'])
  await expect(page.locator('.phone')).toHaveAttribute('href','tel:+13472940944')
  const map = new URL(await page.locator('iframe').getAttribute('src'))
  expect(map.hostname).toBe('www.google.com')
  expect(map.searchParams.get('q')).toBe('Wine to Three, 1043 Flushing Ave, Brooklyn, NY')
})
