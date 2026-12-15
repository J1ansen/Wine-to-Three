(() => {
  if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  function reveal(section) {
    section.removeAttribute('data-reveal-pending')
    section.classList.add('has-entered')
    observer.unobserve(section)
  }

  const observer = new window.IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      reveal(entry.target)
    }
  }, { rootMargin: '0px 0px -32px' })

  document.querySelectorAll('[data-reveal]').forEach(section => {
    if (section.getBoundingClientRect().top > window.innerHeight - 32) {
      section.setAttribute('data-reveal-pending', '')
    }
    section.addEventListener('focusin', () => reveal(section), { once: true })
    observer.observe(section)
  })
})()
