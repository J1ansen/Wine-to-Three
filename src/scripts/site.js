import site from '../data/site.json'

function setupAppearance() {
  const appearance = document.querySelector('.mood')
  const heading = document.querySelector('[data-hero-heading]')
  const emphasis = document.querySelector('#site-title em')
  const description = document.querySelector('.hero-intro')
  const themeColor = document.querySelector('meta[name="theme-color"]')
  const storageKey = 'wine-to-three-period'

  // Keep both daylight images off the default evening loading path.
  function prepareDaylight() {
    document.querySelectorAll('.day-photo img:first-child[data-src], .table-detail img[data-src]').forEach(img => {
      img.src = img.dataset.src
      delete img.dataset.src
    })
  }
  const daylight = appearance.querySelector('#day')
  daylight.addEventListener('focus', prepareDaylight, { once: true })
  daylight.parentElement.addEventListener('pointerenter', prepareDaylight, { once: true })
  if (document.documentElement.dataset.period === 'day') prepareDaylight()

  function showPeriod(period) {
    const evening = period === 'evening'
    const copy = evening ? site.hero.evening : site.hero
    document.documentElement.dataset.period = period
    document.getElementById(period).checked = true
    if (heading && emphasis && description) {
      heading.textContent = copy.heading
      emphasis.querySelector('[data-hero-emphasis]').textContent = copy.emphasis
      description.textContent = copy.description
    }
    themeColor.content = getComputedStyle(document.documentElement)
      .getPropertyValue('--home-background').trim()
  }

  showPeriod(document.documentElement.dataset.period)
  appearance.hidden = false

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let animations = []
  const stopCopyMotion = () => {
    animations.forEach(animation => animation.cancel())
    animations = []
  }
  motion.addEventListener('change', stopCopyMotion)

  appearance.addEventListener('change', async ({ target }) => {
    const period = target.value
    // Persist the intent before decoding so an immediate navigation keeps it.
    try { localStorage.setItem(storageKey, period) } catch {}
    if (period === 'day') prepareDaylight()
    const photo = document.querySelector('.' + period + '-photo img[aria-hidden="false"]')
    if (!motion.matches && photo && !photo.complete) {
      try { await photo.decode() } catch { /* The copy still works without a photo. */ }
    }
    if (!target.checked) return
    stopCopyMotion()
    document.documentElement.dataset.themeChanged = 'true'
    showPeriod(period)
    if (heading && !motion.matches) {
      for (const stroke of emphasis.querySelectorAll('.ink path')) {
        for (const animation of stroke.getAnimations()) {
          animation.currentTime = 0
          animation.play()
        }
      }
      animations = [heading, emphasis, description].map((element, index) =>
        element.animate([
          { opacity: 0, transform: 'translateY(7px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 440, delay: 110 + index * 60, easing: 'ease-out', fill: 'backwards' })
      )
    }
  })
}

setupAppearance()
