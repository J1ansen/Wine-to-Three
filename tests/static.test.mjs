import { readFileSync, existsSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const project = new URL('../', import.meta.url)
const publicAssets = new URL('public/', project)
const at = (file) => new URL(file, project)
const read = (file) => readFileSync(at(file), 'utf8')

test('all destinations build as separate English pages with working assets', () => {
  assert.ok(existsSync(at('dist/index.html')), 'npm run build should generate dist/index.html')
  const html = read('dist/index.html')
  assert.match(html, /<html[^>]+lang="en"/)
  assert.match(html, /family-owned modern Chinese bistro/i)
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/)
  assert.match(html, /id="kitchen-dishes"/)
  assert.doesNotMatch(html, /<video|id="(?:events|find-us)"/)
  const events = read('dist/events/index.html')
  for (const id of ['events', 'find-us', 'contact']) assert.ok(events.includes('id="' + id + '"'))
  assert.match(events, /bistro-tour.mp4/)
  const routes = ['menu', 'our-family', 'visit', 'events']
  for (const section of routes) {
    assert.ok(html.includes('href="/' + section + '/"'), 'no link to ' + section)
    assert.ok(read('dist/' + section + '/index.html').includes('aria-current="page"'))
  }
  for (const file of ['dist/index.html', ...routes.map(route => 'dist/' + route + '/index.html')]) {
    const markup = read(file)
    assert.doesNotMatch(markup, /\p{Script=Han}/u)
    for (const [, resource] of markup.matchAll(/(?:href|src|poster)="(\/(?:assets|_astro)\/[^"]+)"/g)) {
      assert.ok(existsSync(at('dist' + resource)), 'missing asset ' + resource)
    }
  }
  assert.match(read('dist/visit/index.html'), /https:\/\/www.google.com\/maps\/dir\/\?api=1/)
  assert.match(read('dist/our-family/index.html'), /<video[^>]+controls[^>]+preload="none"/)
  assert.match(read('dist/menu/index.html'), /href="\/assets\/wine-to-three-menu\.pdf"/)
  assert.equal(read('dist/assets/wine-to-three-menu.pdf').slice(0, 5), '%PDF-')
})

test('the kitchen renders the full food showcase from the catalog', () => {
  assert.ok(existsSync(at('src/data/site.json')), 'the catalog should have a single source')
  const { menu } = JSON.parse(read('src/data/site.json'))
  const html = read('dist/menu/index.html')
  const menuMarkup = html.match(/<section[^>]+id="kitchen"[\s\S]*?<\/section>/)?.[0]
  assert.ok(menuMarkup)
  assert.match(menuMarkup, /House favorites/)
  const names = [...menu.featured, ...menu.additional].map(item => item.name)
  assert.equal(names.length, new Set(names).size)
  for (const name of ['Scallion Pancake Roll', 'Sichuan Spicy Diced Chicken', 'Mapo Tofu']) {
    assert.ok(names.includes(name), 'missing new dish: ' + name)
  }
  for (const name of names) assert.ok(menuMarkup.includes(name), 'not rendered: ' + name)
  assert.doesNotMatch(menuMarkup, /\b(?:latte|coffee|tea|wine|soda)\b/i)
  assert.doesNotMatch(menuMarkup, /chili oil wontons/i)
  assert.doesNotMatch(menuMarkup, /\$\s?\d/)
})

test('all eleven original site media files are copied to the deployable output', () => {
  const assets = ['day-room.webp', 'day-table.webp', 'evening-room.webp', 'evening-table.webp',
    'beef-noodles.webp', 'spinach-dumplings.webp', 'soup-dumplings.webp', 'cumin-lamb.webp',
    'flushing-ave.webp', 'film-poster.webp', 'inside-wine-to-three.mp4']
  for (const path of assets) {
    const output = at('dist/assets/' + path)
    assert.ok(existsSync(output), 'asset absent from dist: ' + path)
    assert.ok(readFileSync(output).equals(readFileSync(new URL('assets/' + path, publicAssets))),
      'asset differs from the reviewed version: ' + path)
  }
})

test('the homepage uses both approved motifs without decorating the PDF menu', () => {
  const home = read('dist/index.html')
  assert.match(home, /class="section-heading kitchen-art"/)
  assert.doesNotMatch(read('dist/menu/index.html'), /class="section-heading kitchen-art"/)
  for (const file of ['noodles.svg', 'lattice.svg']) {
    assert.ok(existsSync(at('dist/assets/' + file)))
  }
})

test('each route has a distinct local share asset, a public canonical URL and the review indexing policy', () => {
  const images = new Set()
  for (const route of ['/', '/menu/', '/visit/', '/our-family/', '/events/']) {
    const html = read('dist' + route + 'index.html')
    const canonical = new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1])
    const image = new URL(html.match(/property="og:image" content="([^"]+)"/)[1])
    assert.equal(canonical.pathname, route)
    assert.equal(canonical.protocol, 'https:')
    assert.equal(image.origin, canonical.origin)
    assert.equal(html.match(/property="og:url" content="([^"]+)"/)[1], canonical.href)
    assert.match(html, /name="robots" content="noindex, nofollow"/)
    assert.ok(existsSync(at('dist' + image.pathname)))
    images.add(image.href)
  }
  assert.equal(images.size, 5)
  const business = JSON.parse(read('dist/index.html').match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)[1])
  const data = JSON.parse(read('src/data/site.json'))
  assert.equal(business['@type'], 'Restaurant')
  assert.equal(business.address.streetAddress, data.visit.street)
  assert.equal(new URL(business.hasMenu).pathname, '/menu/')
})

test('the text menu includes every category, dish and price, with the printed ingredient note', () => {
  const sections = JSON.parse(read('src/data/printed-menu.json'))
  const html = read('dist/menu/index.html')
  const text = html.slice(html.indexOf('<details'), html.lastIndexOf('</details>'))
    .replace(/<[^>]*>/g, ' ').replaceAll('&amp;', '&').replace(/\s+/g, ' ')
  const prices = []
  for (const section of sections) {
    assert.ok(text.includes(section.title))
    if (section.note) prices.push(...section.note.match(/\$[\d.]+/g) || [])
    for (const item of section.items) {
      assert.ok(text.includes(item.name))
      if (item.price) prices.push(item.price)
      else for (const [label, price] of item.options) {
        assert.ok(text.includes(label))
        prices.push(price.replace(/^\+/, ""))
      }
    }
  }
  assert.deepEqual(text.match(/\$[\d.]+/g), prices)
  assert.match(text, /Coffee Menu Drip \$4\.00/)
  assert.match(text, /Matcha Latte \$6\.25/)
  assert.match(text, /Flavors \+\$0\.50/)
  assert.match(text, /Mapo Tofu \$16 Listed with ground beef/)
  assert.doesNotMatch(text, /vegetarian/i)
})

test('contact details and special characters survive email handoff without sending', async () => {
  const { emailDraft } = await import('../src/scripts/draft.js')
  const { visit } = JSON.parse(read('src/data/site.json'))
  const fields = new URLSearchParams({
    email: 'guest+party@example.org', firstName: 'Renée', subject: 'Events and group visits',
    message: 'Dinner & drinks?\n#2 + 1 &cc=example'
  })
  const draft = new URL(emailDraft(visit.email, fields))
  assert.equal(draft.protocol, 'mailto:')
  assert.equal(draft.pathname, 'winetothree.brooklyn@gmail.com')
  assert.deepEqual([...draft.searchParams.keys()], ['subject','body'])
  assert.equal(draft.searchParams.get('subject'), 'Wine to Three — Events and group visits')
  assert.equal(draft.searchParams.get('body'), 'Dinner & drinks?\r\n#2 + 1 &cc=example\r\n\r\nRenée\r\nReply to: guest+party@example.org')
})
