const list = document.querySelector('.menu-list')
const figure = document.querySelector('.plating')
const photo = figure.querySelector('img')
const caption = figure.querySelector('figcaption span')
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let selection = 0

function showSheet() {
  selection++
  figure.hidden = true
}

figure.querySelector('button').addEventListener('click', () => {
  showSheet()
  document.querySelector('.menu-sheet').focus({ preventScroll: true })
})

list.querySelectorAll('details').forEach(section => {
  const image = section.querySelector('.mini-photo')
  image.addEventListener('error', () => { image.hidden = true })
  section.addEventListener('toggle', async () => {
    if (!section.open) {
      if (!list.querySelector('details[open]')) showSheet()
      return
    }

    const current = ++selection
    const top = section.getBoundingClientRect().top
    if (top < document.querySelector('.masthead').offsetHeight || top > innerHeight * .65) {
      section.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
    if (motion.matches) {
      const items = Array.from(section.querySelectorAll('li')).slice(0, 6)
      items.forEach((item, index) => item.animate(
        [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, delay: index * 40, easing: 'ease-out', fill: 'backwards' }
      ))
    }
    // Wait for the selected file, including on desktop where the inline photo is hidden.
    image.loading = 'eager'
    try {
      await image.decode()
    } catch {
      if (current === selection) showSheet()
      return
    }
    if (current !== selection || !section.open) return
    photo.src = image.src
    caption.textContent = image.alt
    figure.hidden = false
    if (motion.matches) {
      photo.getAnimations().forEach(animation => animation.cancel())
      photo.animate(
        [{ clipPath: 'inset(0 98% 0 0)', opacity: .45 }, { clipPath: 'inset(0)', opacity: 1 }],
        { duration: 760, easing: 'cubic-bezier(.22,.7,.22,1)' }
      )
    }
  })
})

const coffee = list.querySelector('#coffee')
function openCoffee() {
  if (location.hash === '#coffee') coffee.open = true
}
window.addEventListener('hashchange', openCoffee)
document.querySelector('a[href="#coffee"]').addEventListener('click', () => {
  coffee.open = true
})
openCoffee()
