// Regenerate the social previews with the same Chrome used by the UI tests.
import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import data from '../src/data/site.json' with { type: 'json' }

const assets = new URL('../public/assets/', import.meta.url)
const cards = [
  ['home', 'Brooklyn, NY', data.hero.supper[0].src, '50% 38%'],
  ['menu', 'Menu', 'night-overhead.webp', '50% 53%'],
  ['our-family', 'Our family', data.family.table.src, '50% 53%'],
  ['events', 'Events', data.family.film.poster, '50% 50%'],
  ['visit', 'Visit', data.visit.streetView.src, '36% 50%'],
]
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.goto(new URL('share-template.html', import.meta.url).href)
  for (const [slug, label, source, position] of cards) {
    await page.evaluate(async ({ label, source, position, data }) => {
      const photo = document.querySelector('img')
      photo.src = source
      photo.style.objectPosition = position
      document.querySelector('h1').textContent = data.brand.name
      document.querySelector('header').textContent = label
      document.querySelector('p').textContent = data.brand.positioning
      document.querySelector('footer').textContent = data.visit.street + ' · ' + data.visit.city + ', ' + data.visit.state
      await photo.decode()
      await document.fonts.ready
    }, { label, source: new URL(source, assets).href, position, data })
    await page.screenshot({ path: fileURLToPath(new URL('share-' + slug + '.jpg', assets)), quality: 91 })
  }
} finally {
  await browser.close()
}
