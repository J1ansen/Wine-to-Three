const sheet = document.querySelector('.menu-sheet')
const dialog = document.querySelector('#reader')
const viewport = dialog.querySelector('.viewport')
const image = viewport.querySelector('img')
const output = dialog.querySelector('output')
const plus = dialog.querySelector('[data-plus]')
const minus = dialog.querySelector('[data-minus]')
const pointers = new Map()
let zoom = 1
let gesture
let lastTap

function center() {
  const box = viewport.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

// Keep the same point of the menu under the fingers as the sheet grows.
function resize(value, anchor = center(), target = anchor) {
  const before = image.getBoundingClientRect()
  const fractionX = (anchor.x - before.left) / before.width
  const fractionY = (anchor.y - before.top) / before.height
  zoom = Math.max(1, Math.min(value, 6))
  image.style.width = zoom * 100 + '%'
  const after = image.getBoundingClientRect()
  viewport.scrollLeft += after.left + after.width * fractionX - target.x
  viewport.scrollTop += after.top + after.height * fractionY - target.y
  output.textContent = Math.round(zoom * 100) + '%'
  minus.disabled = zoom === 1
  plus.disabled = zoom === 6
}

function fit() {
  resize(1)
  viewport.scrollTo(0, 0)
}

// The supplied artwork uses two narrow text columns flanking a photo strip.
// Use fractions so both columns keep their outer margins on small screens.
function readColumn(side) {
  resize(3.25)
  const margin = image.clientWidth * .018
  const start = image.clientHeight * .085
  viewport.scrollTo(side === 'left' ? margin : image.clientWidth - viewport.clientWidth - margin, start)
}

dialog.querySelectorAll('[data-column]').forEach(button => {
  button.addEventListener('click', () => readColumn(button.dataset.column))
})

if (dialog.showModal) {
  const open = document.querySelector('[data-read-menu]')
  function show(event) {
    const bounds = sheet.querySelector('img').getBoundingClientRect()
    dialog.showModal()
    fit()
    if (viewport.clientWidth > 900) return
    if (event.currentTarget !== sheet || !event.detail) {
      readColumn('left')
      return
    }
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    // Keep prices and names together when tapping either text column.
    if (x < .33 || x > .67) {
      readColumn(x < .33 ? 'left' : 'right')
      viewport.scrollTop = image.clientHeight * y - viewport.clientHeight / 2
    } else {
      const fitBox = image.getBoundingClientRect()
      resize(3.25, { x: fitBox.left + fitBox.width * x, y: fitBox.top + fitBox.height * y }, center())
    }
  }
  open.hidden = false
  open.addEventListener('click', show)
  sheet.setAttribute('aria-haspopup', 'dialog')
  sheet.setAttribute('aria-label', 'Enlarge the Wine to Three menu')
  sheet.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    show(event)
  })
}

dialog.querySelector('[data-close]').onclick = () => dialog.close()
dialog.querySelector('[data-fit]').onclick = fit
plus.onclick = () => resize(zoom * 1.5)
minus.onclick = () => resize(zoom / 1.5)
dialog.addEventListener('close', () => {
  pointers.clear()
  lastTap = undefined
})
dialog.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key === '+' || event.key === '=') plus.click()
  if (event.key === '-') minus.click()
  if (event.key === '0') fit()
})

function measure() {
  const [a, b = a] = pointers.values()
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
  }
}

viewport.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointers.size >= 2) return
  viewport.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, event)
  gesture = measure()
  const tap = pointers.size === 1 && lastTap && event.timeStamp - lastTap.timeStamp < 330 &&
    Math.hypot(event.x - lastTap.x, event.y - lastTap.y) < 24
  if (tap) resize(zoom > 1 ? 1 : 2.5, gesture)
  lastTap = tap || pointers.size > 1 ? undefined : event
})
viewport.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, event)
  const point = measure()
  if (lastTap && Math.hypot(point.x - lastTap.x, point.y - lastTap.y) > 8) lastTap = undefined
  if (pointers.size === 2) {
    resize(zoom * point.distance / Math.max(1, gesture.distance), gesture, point)
  } else {
    viewport.scrollBy(gesture.x - point.x, gesture.y - point.y)
  }
  gesture = point
})
viewport.addEventListener('lostpointercapture', event => {
  pointers.delete(event.pointerId)
  if (pointers.size) gesture = measure()
})
