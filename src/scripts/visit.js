const address = document.querySelector('#street-address')
const copy = document.querySelector('.copy')
const label = copy.querySelector('span')
const feedback = document.querySelector('.copy-feedback')
let reset

copy.hidden = false
copy.addEventListener('click', async () => {
  clearTimeout(reset)
  try {
    await navigator.clipboard.writeText(address.textContent.trim())
    label.textContent = 'Copied'
    feedback.classList.add('sr-only')
    feedback.textContent = 'Address copied to clipboard.'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(address)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    feedback.classList.remove('sr-only')
    feedback.textContent = 'Address selected. Use your device’s Copy command.'
  }
  reset = setTimeout(() => {
    label.textContent = 'Copy address'
    feedback.textContent = ''
  }, 3500)
})

const angles = document.querySelector('.angles')
const buttons = angles.querySelectorAll('button')
const views = document.querySelectorAll('#views img')
const message = document.querySelector('.view-feedback')
const stage = document.querySelector('#views')
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let active = 0
let requested = 0
let start

stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return
  start = { x: event.clientX, y: event.clientY, id: event.pointerId }
  stage.setPointerCapture(event.pointerId)
})
stage.addEventListener('pointercancel', () => { start = null })
stage.addEventListener('pointerup', event => {
  if (start?.id !== event.pointerId) return
  const dx = start.x - event.clientX
  const dy = start.y - event.clientY
  start = null
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) buttons[active + Math.sign(dx)]?.click()
})

buttons.forEach((button, index) => {
  const image = views[index]
  function prepare() {
    if (image.dataset.src) {
      image.src = image.dataset.src
      delete image.dataset.src
    }
  }
  button.addEventListener('pointerenter', prepare, { once: true })
  button.addEventListener('focus', prepare, { once: true })
  button.addEventListener('keydown', event => {
    const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    const next = buttons[index + step]
    if (!step || !next) return
    event.preventDefault()
    next.focus({ preventScroll: true })
    next.click()
  })
  button.addEventListener('click', async () => {
    requested = index
    message.textContent = ''
    prepare()
    if (!image.complete) {
      try { await image.decode() } catch { /* Keep the current photo on failure. */ }
    }
    if (requested !== index) return
    if (!image.naturalWidth) {
      message.textContent = 'Photo unavailable. Try again.'
      image.dataset.src = image.src
      return
    }
    if (index === active) return
    const previous = views[active]
    views.forEach((view, i) => {
      view.getAnimations().forEach(animation => animation.cancel())
      view.setAttribute('aria-hidden', String(i !== index))
      buttons[i].setAttribute('aria-pressed', String(i === index))
    })
    if (motion.matches) {
      const clipPath = index > active ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)'
      previous.animate([{ opacity: 1 }, { opacity: 1 }], 620)
      image.animate([{ clipPath }, { clipPath: 'inset(0)' }], {
        duration: 620, easing: 'cubic-bezier(.22,.7,.22,1)'
      })
    }
    active = index
    angles.scrollTo({
      left: angles.scrollLeft + button.getBoundingClientRect().left - angles.getBoundingClientRect().left
        + (button.offsetWidth - angles.clientWidth) / 2,
      behavior: motion.matches ? 'smooth' : 'instant',
    })
  })
})
angles.hidden = false
