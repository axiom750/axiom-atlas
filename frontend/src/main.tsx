import { Tooltip } from 'radix-ui'
import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/latin-400.css'
import './style.css'
import { Loader } from './components/Loader'
import { Notices } from './Theme'
import { MotionConfig } from 'framer-motion'
class Recovery extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <section className="startup-error" role="alert">
        <h2>Unable to display this page</h2>
        <button onClick={() => this.setState({ failed: false })}>Retry</button> ·{' '}
        <a href={location.pathname.startsWith('/admin') ? '/admin' : '/'}>Return home</a>
      </section>
    ) : (
      this.props.children
    )
  }
}
import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from './api'

// Keep the editor mounted for recovery but hide every private surface, including portals.
function SessionLock() {
  const [locked, lock] = useState(false)
  const [message, explain] = useState('')
  useEffect(() => {
    function expire() {
      document.title = 'Session expired · AxiomAtlas'
      document.documentElement.setAttribute('data-session-locked', '')
      lock(true)
    }
    function changed(event: StorageEvent) {
      if (event.key === 'atlas.logout') expire()
    }
    window.addEventListener('storage', changed)
    window.addEventListener('atlas-expired', expire)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener('atlas-expired', expire)
    }
  }, [])
  async function resume() {
    try {
      const user = await api<{ authenticated: boolean }>('/auth/me')
      if (!user.authenticated) return explain('Sign in first, then try again.')
      document.documentElement.removeAttribute('data-session-locked')
      document.title = 'AxiomAtlas'
      lock(false)
      explain('')
    } catch {
      explain('Unable to check the session. Try again.')
    }
  }
  if (!locked) return null
  return createPortal(
    <section role="alert" className="session-lock startup-error">
      <h2>Session expired</h2>
      <p>Keep this tab open to preserve unsaved changes.</p>
      <a href="/admin" target="_blank" rel="noopener">
        Open sign-in in a new tab
      </a>{' '}
      · <button onClick={resume}>Resume workspace</button>
      <p>{message}</p>
    </section>,
    document.body,
  )
}
const App =
  location.pathname === '/admin/design'
    ? lazy(() => import('./Designer'))
    : /^[/]admin[/]?$/.test(location.pathname)
      ? lazy(() => import('./App'))
      : lazy(() => import('./Docs'))

createRoot(document.getElementById('root')!).render(
  <Tooltip.Provider delayDuration={350}>
    <Recovery>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<Loader page />}>
          <App />
        </Suspense>
        {location.pathname.startsWith('/admin') && <SessionLock />}
        <Notices />
      </MotionConfig>
    </Recovery>
  </Tooltip.Provider>,
)
