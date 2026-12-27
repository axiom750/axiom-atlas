import { useId, useSyncExternalStore } from 'react'
import { Sun, Moon, Monitor } from 'lucide-react'
import { Toaster } from 'sonner'
import './theme.css'

function subscribe(update: () => void) {
  window.addEventListener('atlas-theme', update)
  return () => window.removeEventListener('atlas-theme', update)
}
const modes = [
  ['light', 'Light', Sun],
  ['dark', 'Dark', Moon],
  ['system', 'System', Monitor],
] as const

export function ThemeSwitch() {
  const name = useId()
  const active = useSyncExternalStore(subscribe, () => document.documentElement.dataset.mode)
  return (
    <div className="mode-switch" role="radiogroup" aria-label="Color mode">
      {modes.map(([value, label, Icon]) => (
        <label key={value} title={label}>
          <input
            type="radio"
            name={name}
            aria-label={label}
            value={value}
            checked={active === value}
            onChange={() => dispatchEvent(new CustomEvent('atlas-set-theme', { detail: value }))}
          />
          <Icon aria-hidden="true" />
        </label>
      ))}
    </div>
  )
}
export function Notices() {
  const dark = useSyncExternalStore(subscribe, () =>
    document.documentElement.classList.contains('dark'),
  )
  return (
    <Toaster
      theme={dark ? 'dark' : 'light'}
      closeButton
      position="bottom-right"
      toastOptions={{ className: 'atlas-toast' }}
    />
  )
}
