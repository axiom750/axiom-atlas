import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { TextWrap, Trash2 } from 'lucide-react'
import { useRef, useState, useLayoutEffect, type PointerEvent } from 'react'
import { safeImage } from './Images'

type Frame = { x: number; y: number; width: number }
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max))

// A standard Markdown image title keeps placement beside its own image, including on undo.
export function frameTitle(frame: Frame, original = '') {
  return (
    'atlas-photo:' +
    [Math.round(frame.x * 10000), Math.round(frame.y), Math.round(frame.width)].join(',') +
    (original ? ' ' + original : '')
  )
}
function parse(title: string) {
  const m = /^atlas-photo:(\d{1,5}),(\d{1,6}),(\d{1,4})(?: |$)/.exec(title)
  if (!m) return { frame: null, original: title }
  return {
    frame: { x: clamp(+m[1] / 10000, 1), y: +m[2], width: Math.max(64, +m[3]) },
    original: title.slice(m[0].length),
  }
}

export function NoteImage({ node, editor, updateAttributes, deleteNode }: NodeViewProps) {
  const { src, alt, title } = node.attrs
  const { frame, original } = parse(title || '')
  const box = useRef<HTMLDivElement>(null)
  const [preview, show] = useState<Frame | null>(null)
  const current = preview || frame
  function bounds() {
    const parent = editor.view.dom.getBoundingClientRect()
    const rect = box.current!.getBoundingClientRect()
    return {
      left: rect.left - parent.left,
      top: rect.top - parent.top,
      width: rect.width,
      height: rect.height,
      limit: parent.width,
    }
  }
  const gesture = useRef<{
    start: ReturnType<typeof bounds>
    x: number
    y: number
    corner: string
  } | null>(null)
  function adjust(start: ReturnType<typeof bounds>, corner: string, dx: number, dy: number) {
    let { left, top, width, height, limit } = start
    if (corner) {
      const west = corner.includes('w'),
        north = corner.includes('n')
      const ratio = height / Math.max(width, 1)
      const horizontal = west ? -dx : dx
      const vertical = north ? -dy : dy
      const delta = Math.abs(horizontal) >= Math.abs(vertical) ? horizontal : vertical / ratio
      const max = Math.min(
        west ? left + width : limit - left,
        north ? (top + height) / ratio : Infinity,
      )
      const next = Math.min(max, Math.max(80, width + delta))
      if (west) left += width - next
      if (north) top += (width - next) * ratio
      width = next
    } else {
      left += dx
      top += dy
    }
    return {
      x: clamp(left / Math.max(1, limit - width), 1),
      y: clamp(top, 999999),
      width,
    }
  }
  function commit(next: Frame) {
    updateAttributes({ title: frameTitle(next, original) })
  }
  const paint = useRef(0)
  useLayoutEffect(() => () => cancelAnimationFrame(paint.current), [])
  function cancel() {
    cancelAnimationFrame(paint.current)
    gesture.current = null
    show(null)
  }
  function move(e: PointerEvent<HTMLButtonElement>, finish = false) {
    const drag = gesture.current
    if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    // Shrinking a tall photo can scroll the page as the paper contracts.
    // Count only the pointer's travel for resizes, but follow the page when moving.
    const dx = e.clientX - drag.x
    const dy = (drag.corner ? e.clientY : e.pageY) - drag.y
    const next = adjust(drag.start, drag.corner, dx, dy)
    if (!finish) {
      cancelAnimationFrame(paint.current)
      paint.current = requestAnimationFrame(() => show(next))
      return
    }
    cancel()
    if (dx || dy) commit(next)
  }
  function control(corner = '') {
    const label = corner ? 'Resize image ' + corner : 'Move image'
    return (
      <button
        key={label}
        type="button"
        className={corner ? 'size-grip ' + corner : 'photo-move'}
        aria-label={label}
        title={corner ? 'Resize image' : 'Drag to move · Arrow keys to nudge'}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          e.preventDefault()
          e.currentTarget.focus({ preventScroll: true })
          gesture.current = {
            start: bounds(),
            x: e.clientX,
            y: corner ? e.clientY : e.pageY,
            corner,
          }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={move}
        onPointerUp={(e) => move(e, true)}
        onLostPointerCapture={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            cancel()
            return
          }
          if (!e.key.startsWith('Arrow')) return
          e.preventDefault()
          e.stopPropagation()
          const step = e.shiftKey ? 1 : 10
          commit(
            adjust(
              bounds(),
              corner,
              e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0,
              e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0,
            ),
          )
        }}
      >
        {!corner && <img src={src} alt={alt || ''} draggable={false} />}
      </button>
    )
  }
  // A floating photo can extend past the last line of text. Keep the ruled paper under it.
  useLayoutEffect(() => {
    const el = box.current
    const paper = el?.closest<HTMLElement>('.paper-body')
    if (!el || !paper) return
    function sync() {
      const top = paper!.getBoundingClientRect().top
      const frames = paper!.querySelectorAll<HTMLElement>('.note-photo.floating')
      const bottom = Array.from(frames, (photo) => photo.getBoundingClientRect().bottom - top + 36)
      paper!.style.setProperty('--photo-bottom', Math.ceil(Math.max(0, ...bottom)) + 'px')
    }
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(sync)
    })
    observer.observe(el)
    sync()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      queueMicrotask(sync)
    }
  }, [frame?.y, !!frame])
  return (
    <NodeViewWrapper contentEditable={false}>
      {safeImage(src) && (
        <div
          ref={box}
          className={'note-photo' + (current ? ' floating' : '')}
          style={
            current
              ? {
                  width: current.width,
                  top: current.y,
                  left: current.x * 100 + '%',
                  transform: 'translateX(' + -current.x * 100 + '%)',
                }
              : undefined
          }
        >
          {control()}
          {['nw', 'ne', 'sw', 'se'].map(control)}
          <div className="photo-actions">
            {current && (
              <button
                type="button"
                aria-label="Return image to text"
                title="Return image to text"
                onClick={() => updateAttributes({ title: original || null })}
              >
                <TextWrap />
              </button>
            )}
            <button
              type="button"
              aria-label="Remove image"
              title="Remove image"
              onClick={deleteNode}
            >
              <Trash2 />
            </button>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  )
}
