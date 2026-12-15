const track = document.querySelector('#kitchen-dishes')

if (track) {
  const carousel = track.parentElement
  const controls = carousel.querySelector('.kitchen-controls')
  const previous = controls.querySelector('[data-kitchen-previous]')
  const next = controls.querySelector('[data-kitchen-next]')
  const dishes = Array.from(track.children)
  const edgeTolerance = 1
  const wheelInterval = 300
  const pixelsPerSecond = 32
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let repeat = []
  let cycleWidth = 0
  let frame
  let lastTime
  let position
  let lastAutoScroll
  let manualUntil = 0
  let inView = false
  let hovered = false
  let touching = false
  let targetLeft
  let lastWheelStep = -Infinity
  let pageScrolledAt = -Infinity
  let pageDirection = 0
  let lastWheelDirection = 0

  const end = () => cycleWidth || track.scrollWidth - track.clientWidth

  function updateControls() {
    const limit = end()
    if (targetLeft !== undefined && Math.abs(track.scrollLeft - targetLeft) <= edgeTolerance) {
      targetLeft = undefined
    }
    controls.hidden = limit <= edgeTolerance
    const atStart = String(track.scrollLeft <= edgeTolerance)
    const atEnd = String(track.scrollLeft >= limit - edgeTolerance)
    if (previous.getAttribute('aria-disabled') !== atStart) previous.setAttribute('aria-disabled', atStart)
    if (next.getAttribute('aria-disabled') !== atEnd) next.setAttribute('aria-disabled', atEnd)
  }

  function dishPosition(direction) {
    const limit = end()
    const current = targetLeft ?? track.scrollLeft
    const positions = dishes.map(dish => Math.min(dish.offsetLeft, limit))
    if (cycleWidth) positions.push(cycleWidth)
    if (direction > 0) return positions.find(left => left > current + edgeTolerance)
    return positions.findLast(left => left < current - edgeTolerance)
  }

  function scrollToDish(left) {
    // Successive commands advance from the requested card while scrolling settles.
    targetLeft = left
    track.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' })
  }

  function move(direction) {
    const left = dishPosition(direction)
    if (left !== undefined) scrollToDish(left)
  }

  function advance(now) {
    if (now < manualUntil) {
      lastTime = undefined
    } else {
      if (lastTime === undefined) position = track.scrollLeft
      const elapsed = Math.min(now - (lastTime ?? now), 50)
      // Keep the fractional position even when the browser rounds scrollLeft.
      position = (position + elapsed * pixelsPerSecond / 1000) % cycleWidth
      track.scrollLeft = position
      lastAutoScroll = track.scrollLeft
      lastTime = now
    }
    frame = requestAnimationFrame(advance)
  }

  function updatePlayback() {
    const playing = cycleWidth && inView && !hovered && !touching &&
      !document.hidden && !carousel.querySelector(':focus-visible')
    if (playing) {
      if (frame === undefined) frame = requestAnimationFrame(advance)
    } else {
      cancelAnimationFrame(frame)
      frame = undefined
      lastTime = undefined
    }
  }

  function updateLayout() {
    const originalWidth = dishes.at(-1).getBoundingClientRect().right - dishes[0].getBoundingClientRect().left
    const canLoop = !reducedMotion.matches && originalWidth > track.clientWidth + edgeTolerance
    const oldWidth = cycleWidth
    const left = oldWidth ? track.scrollLeft % oldWidth : track.scrollLeft
    if (canLoop && repeat.length === 0) {
      repeat = dishes.map(dish => {
        const copy = dish.cloneNode(true)
        copy.setAttribute('aria-hidden', 'true')
        copy.inert = true
        return copy
      })
      track.append(...repeat)
    } else if (!canLoop && repeat.length) {
      repeat.forEach(dish => dish.remove())
      repeat = []
    }
    track.toggleAttribute('data-loop', canLoop)
    cycleWidth = canLoop ? repeat[0].getBoundingClientRect().left - dishes[0].getBoundingClientRect().left : 0
    if (oldWidth && oldWidth !== cycleWidth) {
      track.scrollTo({ left: cycleWidth ? left * cycleWidth / oldWidth : left, behavior: 'instant' })
    }
    targetLeft = undefined
    lastTime = undefined
    updateControls()
    updatePlayback()
  }

  carousel.addEventListener('focusin', updatePlayback)
  carousel.addEventListener('keydown', () => queueMicrotask(updatePlayback))
  carousel.addEventListener('pointerup', event => {
    manualUntil = performance.now() + (event.pointerType === 'touch' ? 2800 : 700)
    updatePlayback()
  })
  carousel.addEventListener('focusout', () => queueMicrotask(updatePlayback))
  carousel.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return
    hovered = true
    updatePlayback()
  })
  carousel.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return
    hovered = false
    updatePlayback()
  })
  track.addEventListener('touchstart', () => {
    touching = true
    updatePlayback()
  }, { passive: true })
  function finishTouch(event) {
    touching = event.touches.length > 0
    manualUntil = performance.now() + 2800
    updatePlayback()
  }
  track.addEventListener('touchend', finishTouch, { passive: true })
  track.addEventListener('touchcancel', finishTouch, { passive: true })
  document.addEventListener('visibilitychange', updatePlayback)
  reducedMotion.addEventListener('change', updateLayout)
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= 0.4
    updatePlayback()
  }, { threshold: 0.4 }).observe(track)

  previous.addEventListener('click', () => move(-1))
  next.addEventListener('click', () => move(1))
  track.addEventListener('scroll', () => {
    if (track.scrollLeft !== lastAutoScroll) manualUntil = Math.max(manualUntil, performance.now() + 600)
    updateControls()
  }, { passive: true })
  track.addEventListener('scrollend', () => {
    if (cycleWidth && track.scrollLeft !== lastAutoScroll && track.scrollLeft + edgeTolerance >= cycleWidth) {
      track.scrollLeft = Math.max(0, track.scrollLeft - cycleWidth)
      targetLeft = undefined
    }
  })
  track.addEventListener('pointerdown', () => { targetLeft = undefined })
  if (dishes.length) {
    updateLayout()
    new ResizeObserver(updateLayout).observe(track)
  }

  // Keep a gesture that began on the page scrolling the page.
  window.addEventListener('wheel', event => {
    if (event.defaultPrevented || event.ctrlKey || !event.deltaY) return
    pageDirection = Math.sign(event.deltaY)
    pageScrolledAt = performance.now()
  }, { passive: true })
  track.addEventListener('wheel', event => {
    if (event.ctrlKey) return
    if (event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
      targetLeft = undefined
      return
    }

    const direction = Math.sign(event.deltaY)
    const lastDish = cycleWidth ? dishes.at(-1).offsetLeft : end()
    if (!event.cancelable) return
    if (direction > 0 ? track.scrollLeft >= lastDish - edgeTolerance : track.scrollLeft <= edgeTolerance) return

    const now = performance.now()
    if (direction === lastWheelDirection && now - lastWheelStep < wheelInterval) return
    const left = dishPosition(direction)
    if (left === undefined) return
    if (now - pageScrolledAt < 150 && direction === pageDirection) return
    event.preventDefault()
    lastWheelStep = now
    lastWheelDirection = direction
    scrollToDish(left)
  }, { passive: false })

  track.addEventListener('keydown', event => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return
    switch (event.key) {
      case 'ArrowLeft': move(-1); break
      case 'ArrowRight': move(1); break
      case 'Home': scrollToDish(0); break
      case 'End': scrollToDish(cycleWidth ? dishes.at(-1).offsetLeft : end()); break
      default: return
    }
    event.preventDefault()
  })
}
