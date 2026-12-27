import { CalendarDays, GripHorizontal, Trash2, Check } from 'lucide-react'
import { dateLabel, type Sticky } from './api'
import { createPortal } from 'react-dom'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useDecision } from './components/ui'
export function Stamp({ date, page }: { date: string; page: number }) {
  return (
    <div className="stamp">
      <CalendarDays />
      <time dateTime={date}>{dateLabel(date)}</time>
      <span>Page {String(page).padStart(2, '0')}</span>
    </div>
  )
}
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export function position(note: Sticky, index: number) {
  return {
    width: Number.isFinite(note.width) ? Math.max(124, note.width!) : 208,
    height: Number.isFinite(note.height) ? Math.max(90, note.height!) : 144,
    x: Number.isFinite(note.x) ? clamp(note.x!, 0, 1) : 0.98,
    y: Number.isFinite(note.y) ? Math.max(0, note.y!) : 24 + index * 185,
  }
}
const colors = ['lemon', 'mint', 'rose', 'sky'] as const
type PadProps = { paper: RefObject<HTMLDivElement | null>; add: (note: Sticky) => void }
export function StickyPad(props: PadProps) {
  return (
    <div role="group" aria-label="Sticky notes" className="sticky-stack ml-auto">
      {colors.map((color) => (
        <Pad key={color} {...props} color={color} />
      ))}
    </div>
  )
}
function Pad({
  color,
  paper,
  add,
}: {
  color: Sticky['color']
  paper: RefObject<HTMLDivElement | null>
  add: (note: Sticky) => void
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [preview, show] = useState<{
    left: number
    top: number
    width: number
    inside: boolean
  } | null>(null)
  function target(x: number, y: number) {
    const rect = paper.current!.getBoundingClientRect()
    const width = Math.min(208, rect.width)
    const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
    const left = clamp(x - width / 2, rect.left, rect.right - width)
    const top = Math.max(rect.top, y - 24)
    return {
      inside,
      left,
      top,
      width,
      x: (left - rect.left) / Math.max(1, rect.width - width),
      y: top - rect.top,
    }
  }
  function insert(x: number, y: number) {
    add({ id: crypto.randomUUID(), text: '', color, x, y })
  }
  return (
    <>
      <button
        type="button"
        className={'sticky-pad ' + color}
        aria-label={'Drag ' + color + ' sticky onto the page'}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          start.current = { x: e.clientX, y: e.clientY }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const origin = start.current
          if (!origin || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 4)
            show(target(e.clientX, e.clientY))
        }}
        onPointerUp={(e) => {
          const origin = start.current
          if (!origin) return
          start.current = null
          show(null)
          if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) <= 4) {
            insert(0.7, Math.max(32, 170 - paper.current!.getBoundingClientRect().top))
            return
          }
          const drop = target(e.clientX, e.clientY)
          if (drop.inside) insert(drop.x, drop.y)
        }}
        onLostPointerCapture={() => {
          start.current = null
          show(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            start.current = null
            show(null)
          }
        }}
        onClick={(e) => {
          if (e.detail === 0) insert(0.5, 32)
        }}
      >
        <span />
      </button>
      {preview &&
        createPortal(
          <div
            className={'sticky-preview ' + color}
            style={
              preview.inside
                ? { left: preview.left, top: preview.top, width: preview.width }
                : {
                    left: preview.left + preview.width / 2,
                    top: preview.top,
                    width: 38,
                    height: 38,
                  }
            }
          />,
          document.body,
        )}
    </>
  )
}

type Bounds = { left: number; top: number; width: number; height: number; limit: number }
function resize(box: Bounds, corner: string, dx: number, dy: number) {
  const west = corner.includes('w'),
    north = corner.includes('n')
  const right = box.left + box.width,
    bottom = box.top + box.height
  const width = clamp(box.width + (west ? -dx : dx), 124, west ? right : box.limit - box.left)
  const height = clamp(box.height + (north ? -dy : dy), 90, north ? bottom : Infinity)
  const left = west ? right - width : box.left
  return {
    width,
    height,
    x: clamp(left / Math.max(1, box.limit - width), 0, 1),
    y: north ? bottom - height : box.top,
  }
}

export function Stickies({
  notes,
  change,
}: {
  notes: Sticky[]
  change: (notes: Sticky[]) => void
}) {
  const sizing = useRef<{ box: Bounds; startX: number; startY: number } | null>(null)
  const { ask, dialog } = useDecision()
  const layer = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null)
  const [front, raise] = useState('')
  const [preview, showPreview] = useState<{ id: string; patch: Partial<Sticky> } | null>(null)
  const pending = useRef<typeof preview>(null)
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  function update(id: string, patch: Partial<Sticky>) {
    change(notes.map((n) => (n.id === id ? { ...n, ...patch } : n)))
  }
  function previewChange(id: string, patch: Partial<Sticky>) {
    pending.current = { id, patch }
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      showPreview(pending.current)
    })
  }
  function finishGesture(commit: boolean) {
    const placement = pending.current
    pending.current = null
    cancelAnimationFrame(frame.current)
    frame.current = 0
    showPreview(null)
    drag.current = null
    sizing.current = null
    if (commit && placement) update(placement.id, placement.patch)
  }
  return (
    <div className="stickies" ref={layer}>
      {dialog}
      {notes.map((n, i) => {
        const moving = preview?.id === n.id
        const { x, y, width, height } = position(moving ? { ...n, ...preview.patch } : n, i)
        const bounds = () => {
          const limit = layer.current!.clientWidth
          const actual = Math.min(width, limit)
          return { left: x * (limit - actual), top: y, width: actual, height, limit }
        }
        return (
          <div
            key={n.id}
            className={'sticky-paper ' + n.color + (moving ? ' sticky-preview' : '')}
            style={{
              width,
              height,
              left: x * 100 + '%',
              top: y,
              transform: 'translateX(' + -x * 100 + '%) rotate(' + (i % 2 ? 1 : -1) + 'deg)',
              zIndex: n.id === front ? 3 : 1,
            }}
            onFocus={() => raise(n.id)}
            onPointerDown={() => raise(n.id)}
          >
            <button
              className="grip"
              type="button"
              aria-label="Move sticky"
              onPointerDown={(e) => {
                if (e.button !== 0) return
                const parent = layer.current!.getBoundingClientRect()
                const width = e.currentTarget.parentElement!.offsetWidth
                drag.current = {
                  id: n.id,
                  dx: e.clientX - parent.left - x * (parent.width - width),
                  dy: e.clientY - parent.top - y,
                }
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                const d = drag.current
                if (!d || d.id !== n.id || !e.currentTarget.hasPointerCapture(e.pointerId)) return
                const parent = layer.current!.getBoundingClientRect()
                const width = e.currentTarget.parentElement!.offsetWidth
                previewChange(n.id, {
                  x: clamp(
                    (e.clientX - parent.left - d.dx) / Math.max(1, parent.width - width),
                    0,
                    1,
                  ),
                  y: Math.round(clamp(e.clientY - parent.top - d.dy, 0, parent.height - 36)),
                })
              }}
              onPointerUp={() => finishGesture(true)}
              onLostPointerCapture={() => finishGesture(false)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && drag.current) finishGesture(false)
                if (!e.key.startsWith('Arrow')) return
                e.preventDefault()
                const dx = e.key === 'ArrowLeft' ? -0.04 : e.key === 'ArrowRight' ? 0.04 : 0
                const dy = e.key === 'ArrowUp' ? -16 : e.key === 'ArrowDown' ? 16 : 0
                update(n.id, { x: clamp(x + dx, 0, 1), y: Math.max(0, y + dy) })
              }}
            >
              <GripHorizontal />
            </button>
            {['nw', 'ne', 'sw', 'se'].map((corner) => (
              <button
                key={corner}
                type="button"
                className={'size-grip ' + corner}
                aria-label={'Resize sticky ' + corner}
                onPointerDown={(e) => {
                  if (e.button !== 0) return
                  e.preventDefault()
                  sizing.current = { box: bounds(), startX: e.pageX, startY: e.pageY }
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerMove={(e) => {
                  const initial = sizing.current
                  if (!initial || !e.currentTarget.hasPointerCapture(e.pointerId)) return
                  previewChange(
                    n.id,
                    resize(initial.box, corner, e.pageX - initial.startX, e.pageY - initial.startY),
                  )
                }}
                onPointerUp={() => finishGesture(true)}
                onLostPointerCapture={() => finishGesture(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && sizing.current) finishGesture(false)
                  if (!e.key.startsWith('Arrow')) return
                  e.preventDefault()
                  const step = e.shiftKey ? 1 : 10
                  update(
                    n.id,
                    resize(
                      bounds(),
                      corner,
                      e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0,
                      e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0,
                    ),
                  )
                }}
              />
            ))}
            <div className="colors">
              <button
                aria-label="Duplicate sticky"
                title="Duplicate"
                onClick={() =>
                  change([
                    ...notes,
                    { ...n, id: crypto.randomUUID(), x: Math.max(0, x - 0.08), y: y + 42 },
                  ])
                }
              >
                <span className="material-symbols-rounded">content_copy</span>
              </button>
              <button
                aria-label="Bring sticky to front"
                title="Bring to front"
                onClick={() => {
                  change([...notes.filter((v) => v.id !== n.id), n])
                  raise(n.id)
                }}
              >
                <span className="material-symbols-rounded">flip_to_front</span>
              </button>
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={n.color === c}
                  className={c}
                  onClick={() => update(n.id, { color: c })}
                >
                  {n.color === c && <Check />}
                </button>
              ))}
              <button
                className="ml-auto"
                type="button"
                aria-label="Remove sticky"
                onClick={() =>
                  ask({
                    title: 'Remove sticky note?',
                    detail: 'This will remove the sticky from your diary.',
                    action: 'Remove sticky',
                    run: () => change(notes.filter((x) => x.id !== n.id)),
                  })
                }
              >
                <Trash2 />
              </button>
            </div>
            <textarea
              aria-label="Sticky note"
              autoFocus={!n.text}
              placeholder="Type or paste a reminder"
              value={n.text}
              onChange={(e) => update(n.id, { text: e.target.value })}
            />
          </div>
        )
      })}
    </div>
  )
}
