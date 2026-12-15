// The document, not the sticky header, owns #top.
const header = document.querySelector('.masthead')
const root = document.documentElement
let last = 0
let direction = 0
let distance = 0

function measure() {
  root.style.setProperty('--header-height', header.offsetHeight + 'px')
  root.toggleAttribute('data-smart-nav', innerHeight > header.offsetHeight * 3)
}

function update() {
  const y = Math.max(0, window.scrollY)
  const delta = y - last
  last = y
  if (y <= header.offsetHeight) {
    header.removeAttribute('data-away')
    distance = 0
    return
  }
  if (!delta) return
  if (direction !== Math.sign(delta)) distance = 0
  direction = Math.sign(delta)
  distance += Math.abs(delta)
  if (distance >= (direction > 0 ? 30 : 14)) {
    // Anchor links reserve the header's height. Fill that space when the jump lands.
    const target = direction > 0 && location.hash && document.querySelector('section:target')
    const anchored = target && Math.abs(target.getBoundingClientRect().top - header.offsetHeight) <= 1
    header.toggleAttribute('data-away', direction > 0 && !anchored)
  }
}

measure()
new ResizeObserver(measure).observe(header)
window.addEventListener('resize', measure)
window.addEventListener('scroll', update, { passive: true })
header.addEventListener('focusin', () => header.removeAttribute('data-away'))
