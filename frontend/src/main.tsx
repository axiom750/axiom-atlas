import { Tooltip } from 'radix-ui'
import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/latin-400.css'
import 'material-symbols/rounded.css'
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
import { lazy, Suspense } from 'react'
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
        <Notices />
      </MotionConfig>
    </Recovery>
  </Tooltip.Provider>,
)
