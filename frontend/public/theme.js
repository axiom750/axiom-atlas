// Resolve the palette before loading CSS or hydrating the controls.
;(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const key = 'atlas.color-mode'
  let frame
  function apply(mode) {
    if (!['light', 'dark', 'system'].includes(mode)) mode = 'system'
    const dark = mode === 'system' ? system.matches : mode === 'dark'
    if (root.dataset.mode) {
      root.classList.add('changing-theme')
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => root.classList.remove('changing-theme'))
      })
    }
    root.dataset.mode = mode
    root.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]').content = dark ? '#1b1e23' : '#ffffff'
    window.dispatchEvent(new Event('atlas-theme'))
  }
  let mode
  try {
    mode = localStorage.getItem(key) || localStorage.getItem('theme')
  } catch {
    /* System is the fallback when browser storage is blocked. */
  }
  apply(mode)
  system.addEventListener('change', () => {
    if (root.dataset.mode === 'system') apply('system')
  })
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) apply(event.newValue)
  })
  window.addEventListener('atlas-set-theme', (event) => {
    apply(event.detail)
    try {
      localStorage.setItem(key, root.dataset.mode)
    } catch {
      /* This tab still updates. */
    }
  })
})()
