import { Tooltip } from 'radix-ui'
import { Toaster } from 'sonner'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource/jetbrains-mono/latin-400.css'
import 'material-symbols/rounded.css'
import './style.css'
import { lazy, Suspense } from 'react'
const App =
  location.pathname === '/admin/design'
    ? lazy(() => import('./Designer'))
    : /^[/]admin[/]?$/.test(location.pathname)
      ? lazy(() => import('./App'))
      : lazy(() => import('./Docs'))

createRoot(document.getElementById('root')!).render(
  <Tooltip.Provider delayDuration={350}>
    <Suspense fallback={null}>
      <App />
    </Suspense>
    <Toaster position="bottom-right" toastOptions={{ className: 'atlas-toast' }} />
  </Tooltip.Provider>,
)
