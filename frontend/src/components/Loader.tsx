import { useEffect, useState } from 'react'

export function Loader({ page = false }: { page?: boolean }) {
  const [visible, show] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => show(true), 160)
    return () => window.clearTimeout(timer)
  }, [])
  if (!visible) return null
  return (
    <div className={page ? 'atlas-loader page-loader' : 'atlas-loader'} role="status">
      <span className="sr-only">Loading…</span>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="16" cy="16" r="13" opacity=".15" />
        <circle cx="16" cy="16" r="13" strokeDasharray="28 54" strokeLinecap="round" />
      </svg>
    </div>
  )
}
