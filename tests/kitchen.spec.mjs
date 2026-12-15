import { test, expect } from '@playwright/test'

test('the wheel moves the kitchen carousel in both directions and releases the page at its ends', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/menu/#kitchen')
  const track = page.getByRole('list', { name: 'Featured dishes' })
  const previous = page.getByRole('button', { name: 'Previous dish' })
  const next = page.getByRole('button', { name: 'Next dish' })
  const scrollLeft = () => track.evaluate(element => element.scrollLeft)
  const scrollTop = () => page.evaluate(() => window.scrollY)

  await track.hover()
  await expect(previous).toBeDisabled()
  const pageStart = await scrollTop()
  await page.mouse.wheel(0, -160)
  await expect.poll(scrollTop).toBeLessThan(pageStart)
  await track.hover()
  const beforeMove = await scrollTop()
  await page.mouse.wheel(0, 160)
  await expect.poll(scrollLeft).toBeGreaterThan(0)
  expect(await scrollTop()).toBe(beforeMove)

  await page.mouse.wheel(0, -160)
  await expect.poll(scrollLeft).toBe(0)

  await track.focus()
  await track.press('End')
  await expect(next).toBeDisabled()
  await track.hover()
  const pageEnd = await scrollTop()
  await page.mouse.wheel(0, 160)
  await expect.poll(scrollTop).toBeGreaterThan(pageEnd)
  await expect(next).toBeDisabled()
})

test('on a narrow viewport, controls and arrow keys bring dishes into view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/menu/#kitchen')
  const track = page.getByRole('list', { name: 'Featured dishes' })
  const next = page.getByRole('button', { name: 'Next dish' })
  await expect(track.getByRole('listitem')).toHaveCount(7)
  await next.click()
  await expect(track.getByRole('figure', { name: 'Spinach Pan-Fried Dumplings', exact: true })).toBeInViewport({ ratio: 0.9 })
  await track.focus()
  await track.press('ArrowRight')
  await expect(track.getByRole('figure', { name: 'Black Truffle Chicken Soup Dumplings', exact: true })).toBeInViewport({ ratio: 0.9 })
  await track.press('End')
  await expect(track.getByRole('figure', { name: 'Mapo Tofu', exact: true })).toBeInViewport({ ratio: 0.9 })
})

test('the strip advances steadily, pauses on hover and resumes on pointer leave', async ({ page }) => {
  await page.goto('/#kitchen')
  const track = page.getByRole('list', { name: 'Featured dishes' })
  const scrollLeft = () => track.evaluate(element => element.scrollLeft)
  await expect(page.getByRole('button', { name: /^(Pause|Play) dishes$/ })).toHaveCount(0)
  await expect.poll(scrollLeft).toBeGreaterThan(0)
  const positions = await track.evaluate(async element => {
    const samples = [element.scrollLeft]
    for (let i = 0; i < 3; i++) {
      await new Promise(resolve => setTimeout(resolve, 200))
      samples.push(element.scrollLeft)
    }
    return samples
  })
  for (let i = 1; i < positions.length; i++) {
    expect(positions[i] - positions[i - 1]).toBeGreaterThan(1)
    expect(positions[i] - positions[i - 1]).toBeLessThan(20)
  }
  await track.hover()
  const pausedAt = await scrollLeft()
  await page.waitForTimeout(400)
  expect(await scrollLeft()).toBe(pausedAt)
  await page.mouse.move(2, 2)
  await expect.poll(scrollLeft).toBeGreaterThan(pausedAt)
})

test('the first dish follows the last at the normal card gap and scrolling continues across the seam', async ({ page }) => {
  await page.goto('/#kitchen')
  const track = page.getByRole('list', { name: 'Featured dishes' })
  await track.hover()
  await expect(track.getByRole('listitem')).toHaveCount(7)
  const { cycle, repeatName, lastName, gap, firstGap } = await track.evaluate(element => {
    const [first, second, , , , , last, repeat] = element.children
    const cycle = repeat.getBoundingClientRect().left - first.getBoundingClientRect().left
    element.scrollLeft = cycle - 12
    return {
      cycle,
      repeatName: repeat.querySelector('figcaption').textContent,
      lastName: last.querySelector('figcaption').textContent,
      gap: repeat.getBoundingClientRect().left - last.getBoundingClientRect().right,
      firstGap: second.getBoundingClientRect().left - first.getBoundingClientRect().right,
    }
  })
  expect(lastName).toBe('Mapo Tofu')
  expect(repeatName).toBe('Beef Noodle Soup')
  expect(gap).toBeCloseTo(firstGap, 1)
  await page.mouse.move(2, 2)
  await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeLessThan(cycle / 2)
  await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeGreaterThan(2)
})

test('autoplay starts paused when reduced motion is enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#kitchen')
  const track = page.getByRole('list', { name: 'Featured dishes' })
  await expect(page.getByRole('button', { name: 'Previous dish' })).toBeDisabled()
  await page.waitForTimeout(400)
  expect(await track.evaluate(element => element.scrollLeft)).toBe(0)
})
