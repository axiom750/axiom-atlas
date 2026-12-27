import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { List } from 'lucide-react'
import { Popover } from 'radix-ui'
import { toast } from 'sonner'
import { Modal } from './components/ui'
import { Icon } from './Canvas'

export function ReaderTools({ outline }: { outline?: HTMLElement | null } = {}) {
  const panel = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const [heads, list] = useState<HTMLElement[]>([])
  const [active, mark] = useState('')
  const [image, zoom] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    let dispose = () => {}
    const init = requestAnimationFrame(() => {
      const article = panel.current!.closest('article')!
      const headings = Array.from(article.querySelectorAll<HTMLElement>('.prose :is(h1,h2,h3,h4)'))
      const seen = new Set<string>()
      headings.forEach((h, i) => {
        const base =
          (h.textContent || '')
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, '-')
            .replace(/^-|-$/g, '') || 'section'
        let id = h.id || base
        if (seen.has(id)) id += '-' + i
        while (seen.has(id)) id += '-2'
        h.id = id
        seen.add(id)
      })
      list(headings)
      const images = Array.from(article.querySelectorAll<HTMLImageElement>('.prose img:not(a img)'))
      function enlarge(e: Event) {
        if (e instanceof KeyboardEvent && !['Enter', ' '].includes(e.key)) return
        e.preventDefault()
        zoom(e.currentTarget as HTMLImageElement)
      }
      images.forEach((img) => {
        img.tabIndex = 0
        img.setAttribute('role', 'button')
        img.setAttribute('aria-label', 'Enlarge ' + (img.alt || 'image'))
        img.addEventListener('click', enlarge)
        img.addEventListener('keydown', enlarge)
      })
      let frame = 0
      function update() {
        frame = 0
        const max = document.documentElement.scrollHeight - innerHeight
        if (progress.current)
          progress.current.style.transform =
            'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1) + ')'
        mark(
          headings.filter((h) => h.getBoundingClientRect().top <= 130).at(-1)?.id ||
            headings[0]?.id ||
            '',
        )
      }
      function scroll() {
        if (!frame) frame = requestAnimationFrame(update)
      }
      const observer = new ResizeObserver(scroll)
      observer.observe(article)
      window.addEventListener('scroll', scroll, { passive: true })
      const hash = location.hash.slice(1)
      if (hash) headings.find((h) => encodeURIComponent(h.id) === hash)?.scrollIntoView()
      update()
      dispose = () => {
        observer.disconnect()
        window.removeEventListener('scroll', scroll)
        cancelAnimationFrame(frame)
        images.forEach((img) => {
          img.removeEventListener('click', enlarge)
          img.removeEventListener('keydown', enlarge)
        })
      }
    })
    return () => {
      cancelAnimationFrame(init)
      dispose()
    }
  }, [])
  const [open, setOpen] = useState(false)
  const contents = heads.length > 0 && outline && (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label="On this page" title="On this page">
        <List />
      </Popover.Trigger>
      <Popover.Content
        className="reader-outline"
        align="end"
        sideOffset={6}
        collisionPadding={15}
        aria-label="Page outline"
      >
        <strong>On this page</strong>
        {heads.map((h) => (
          <div key={h.id}>
            <a
              aria-current={h.id === active ? 'location' : undefined}
              onClick={() => setOpen(false)}
              href={'#' + encodeURIComponent(h.id)}
            >
              {h.textContent}
            </a>
            <button
              aria-label={'Copy link to ' + h.textContent}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    location.href.split('#')[0] + '#' + encodeURIComponent(h.id),
                  )
                  toast.success('Heading link copied')
                } catch {
                  toast.error('Clipboard unavailable')
                }
              }}
            >
              <Icon name="link" />
            </button>
          </div>
        ))}
      </Popover.Content>
    </Popover.Root>
  )
  return (
    <div ref={panel}>
      <div className="read-progress" ref={progress} />
      {outline && createPortal(contents, outline)}
      {image && (
        <Modal kind="image-viewer" title={image.alt || 'Image'} close={() => zoom(null)}>
          <img src={image.src} alt={image.alt} />
        </Modal>
      )}
    </div>
  )
}
