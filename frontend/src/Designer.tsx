import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { api, type Entry, type Row, type Values, readBlocks } from './api'
import { key, placements, placementFor, pageTags, topics } from './topics'
import { Canvas, designOf, Icon, type Part, type Design, webLink } from './Canvas'
import { PicturePicker } from './Images'
import { StickyPad, Stickies } from './Diary'
import { Choice } from './components/ui'
import Rich from './Rich'
import Docs from './Docs'
import './designer.css'

const edges = ['Left', 'Right', 'Top', 'Bottom']
const dockKey = 'atlas-doc-toolbar'
function nearestEdge(x: number, y: number) {
  const distances = [x, window.innerWidth - x, y, window.innerHeight - y]
  return edges[distances.indexOf(Math.min(...distances))]
}

function Toolbar({
  edge,
  move,
  children,
}: {
  edge: string
  move: (value: string) => void
  children: React.ReactNode
}) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const [drag, setDrag] = useState<{ dx: number; dy: number; target: string } | null>(null)
  function cancel() {
    start.current = null
    setDrag(null)
  }
  return (
    <>
      {drag && <div aria-hidden="true" className="dock-target" data-edge={drag.target} />}
      <div
        className="insert-dock"
        role="group"
        aria-label="Page tools"
        style={drag ? { translate: drag.dx + 'px ' + drag.dy + 'px', zIndex: 60 } : undefined}
      >
        <button
          className="dock-control"
          title="Drag to an edge or use arrow keys"
          aria-label="Move toolbar"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.focus({ preventScroll: true })
            e.currentTarget.setPointerCapture(e.pointerId)
            start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
          }}
          onPointerMove={(e) => {
            const origin = start.current
            if (!origin || origin.id !== e.pointerId) return
            const dx = e.clientX - origin.x,
              dy = e.clientY - origin.y
            if (!drag && Math.hypot(dx, dy) < 5) return
            setDrag({ dx, dy, target: nearestEdge(e.clientX, e.clientY) })
          }}
          onPointerUp={(e) => {
            const origin = start.current
            if (!origin || origin.id !== e.pointerId) return
            if (drag || Math.hypot(e.clientX - origin.x, e.clientY - origin.y) >= 5)
              move(nearestEdge(e.clientX, e.clientY))
            cancel()
          }}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            const directions: Record<string, string> = {
              ArrowUp: 'Top',
              ArrowDown: 'Bottom',
              ArrowLeft: 'Left',
              ArrowRight: 'Right',
            }
            if (e.key === 'Escape') {
              cancel()
              return
            }
            if (directions[e.key]) {
              e.preventDefault()
              cancel()
              move(directions[e.key])
            }
          }}
        >
          <Icon name="drag_indicator" />
        </button>
        <span className="sr-only" aria-live="polite">
          Toolbar docked {edge.toLowerCase()}. Use arrow keys to move.
        </span>
        {children}
      </div>
    </>
  )
}
type DropPoint = { index: number; pair?: number; hint: string; style: React.CSSProperties }
function dropPoint(sheet: HTMLElement | null, x: number, y: number): DropPoint | undefined {
  if (!sheet || document.elementFromPoint(x, y)?.closest('.insert-dock,.design-bar')) return
  const area = sheet.getBoundingClientRect()
  if (x < area.left || x > area.right || y < area.top - 12 || y > area.bottom) return
  const cells = Array.from(sheet.querySelectorAll(':scope > .doc-canvas > .doc-part'), (el) =>
    el.getBoundingClientRect(),
  )
  for (let i = 0; i < cells.length; i++) {
    const box = cells[i]
    const paired = cells[i + 1]?.top === box.top
    const last = paired ? i + 1 : i
    if (y <= box.bottom + 10 || last === cells.length - 1) {
      const side =
        x < area.left + area.width * 0.22
          ? 'left'
          : x > area.right - area.width * 0.22
            ? 'right'
            : null
      const inset = Math.min(box.height * 0.25, 50)
      if (
        !paired &&
        window.innerWidth > 680 &&
        y > box.top + inset &&
        y < box.bottom - inset &&
        (side || x > box.right)
      ) {
        const left = side === 'left'
        return {
          index: left ? i : i + 1,
          pair: i,
          hint: left ? 'Place left' : 'Place right',
          style: {
            top: box.top,
            left: area.left + (left ? 0 : area.width / 2 + 10),
            width: area.width / 2 - 10,
            height: box.height,
          },
        }
      }
      const before = y < box.top + box.height / 2
      return {
        index: before ? i : last + 1,
        hint: before ? 'Insert above' : 'Insert below',
        style: {
          top: (before ? box.top - 6 : box.bottom + 6) - 2,
          left: area.left,
          width: area.width,
          height: 4,
        },
      }
    }
    i = last
  }
}

function ToolButton({
  label,
  icon,
  paper,
  place,
}: {
  label: string
  icon: string
  paper: React.RefObject<HTMLDivElement | null>
  place: (target?: DropPoint) => void
}) {
  const origin = useRef<{ id: number; x: number; y: number } | null>(null)
  const dragged = useRef(false)
  const [pointer, track] = useState<{ x: number; y: number; target?: DropPoint } | null>(null)
  function stop() {
    origin.current = null
    track(null)
  }
  useEffect(() => {
    if (!pointer) return
    const { x, y } = pointer
    const speed = y < 96 ? -14 : y > innerHeight - 72 ? 14 : 0
    if (!speed) return
    const timer = window.setInterval(() => {
      const previous = window.scrollY
      window.scrollBy(0, speed)
      if (previous !== window.scrollY) track({ x, y, target: dropPoint(paper.current, x, y) })
    }, 24)
    return () => window.clearInterval(timer)
  }, [pointer?.x, pointer?.y, paper])
  return (
    <>
      <button
        type="button"
        title={'Add ' + label}
        className="part-source"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          dragged.current = false
          origin.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
          e.currentTarget.focus({ preventScroll: true })
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const first = origin.current
          if (first?.id !== e.pointerId) return
          const x = e.clientX,
            y = e.clientY
          if (!dragged.current && Math.hypot(x - first.x, y - first.y) < 6) return
          dragged.current = true
          track({ x, y, target: dropPoint(paper.current, x, y) })
        }}
        onPointerUp={(e) => {
          if (origin.current?.id !== e.pointerId) return
          const target = dragged.current && dropPoint(paper.current, e.clientX, e.clientY)
          stop()
          if (target) place(target)
        }}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            dragged.current = true
            stop()
          }
        }}
        onClick={(e) => {
          if (!dragged.current || e.detail === 0) place()
        }}
      >
        <Icon name={icon} />
        {label}
      </button>
      {pointer &&
        createPortal(
          <div aria-hidden="true" className="part-drag">
            {pointer.target && (
              <div
                className={'part-target ' + (pointer.target.pair === undefined ? 'line' : 'side')}
                style={pointer.target.style}
              />
            )}
            <div
              className="part-ghost"
              style={{
                left: Math.max(6, Math.min(innerWidth - 184, pointer.x + 12)),
                top: pointer.y < 56 ? pointer.y + 16 : pointer.y - 48,
              }}
            >
              <Icon name={icon} />
              {pointer.target?.hint || label}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

const tools: [Part['kind'], string, string][] = [
  ['text', 'notes', 'Text'],
  ['heading', 'title', 'Heading'],
  ['image', 'image', 'Image'],
  ['code', 'code', 'Code'],
  ['video', 'smart_display', 'Video'],
  ['link', 'link', 'Reference'],
  ['divider', 'horizontal_rule', 'Divider'],
]
const blank: Entry = {
  id: 'new',
  title: '',
  topic: 'Java',
  section: 'directory',
  tags: '',
  published: false,
  body: '',
  updated_at: '',
}
const url = '/admin/design'
export default function Designer() {
  const params = new URLSearchParams(location.search)
  const id = params.get('entry')
  const topic = params.get('topic')?.trim()
  const [entry, set] = useState<Entry>()
  const [rows, show] = useState<Row[]>()
  const [error, fail] = useState('')
  const [filter, search] = useState('')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', localStorage.theme === 'dark')
    async function load() {
      const me = await api<{ authenticated: boolean }>('/auth/me')
      if (!me.authenticated) {
        location.replace('/admin')
        return
      }
      const directory = (await api<Row[]>('/library')).filter((r) => r.section === 'directory')
      show(directory)
      if (!id && !topic) return
      const seed = topics.find((t) => key(t.name) === key(topic || ''))
      const tab = params.get('tab')
      const role =
        params.get('placement') ||
        (tab === 'Examples' ? 'atlas:examples' : tab === 'Guides' ? 'guide' : 'atlas:overview')
      const name = seed?.name || topic
      const candidates = directory.filter(
        (r) => key(r.topic) === key(name || '') && placementFor(r.tags) === role,
      )
      const remembered =
        role === 'guide' && name ? sessionStorage.getItem('atlas-guide:' + key(name)) : null
      const existing =
        candidates.find((r) => r.id === remembered) ||
        candidates.find((r) => r.published) ||
        candidates[0]
      const target = id || existing?.id || 'new'
      const example = role === 'atlas:examples'
      const initial = name
        ? {
            ...blank,
            topic: name,
            title: role === 'guide' ? '' : name + (example ? ' examples' : ' overview'),
            tags: role === 'guide' ? '' : role,
            body:
              role === 'guide' || !seed
                ? ''
                : example
                  ? seed.task + '\n\n' + '```' + '\n' + seed.sample + '\n' + '```'
                  : seed.intro,
          }
        : blank
      const item =
        target === 'new' ? initial : await api<Entry>('/library/' + encodeURIComponent(target))
      if (item.section !== 'directory') throw Error('Choose a Directory page.')
      set(item)
    }
    load().catch((e) => fail(e.message))
  }, [id, topic])
  if (entry) return <Editor original={entry} directory={rows || []} />
  if ((id || topic) && !error) return <p className="design-index">Opening document…</p>
  return (
    <div className="design-index">
      <a href="/admin">
        <Icon name="arrow_back" /> Workspace
      </a>
      <div>
        <h1>Design docs</h1>
        <a className="design-primary" href={url + '?entry=new'}>
          <Icon name="add" />
          New document
        </a>
      </div>
      <div className="design-topics">
        {topics.map((t) => (
          <section key={t.name}>
            <strong>
              <t.icon />
              {t.name}
            </strong>
            {placements.slice(1).map(([role, label]) => {
              const live = rows?.find(
                (r) =>
                  r.published &&
                  r.topic.toLowerCase() === t.name.toLowerCase() &&
                  placementFor(r.tags) === role,
              )
              return (
                <a
                  key={role}
                  href={
                    url +
                    '?entry=' +
                    (live
                      ? encodeURIComponent(live.id)
                      : 'new&topic=' + encodeURIComponent(t.name) + '&placement=' + role)
                  }
                >
                  {label}
                  <Icon name={live ? 'edit' : 'add'} />
                </a>
              )
            })}
          </section>
        ))}
      </div>
      <input
        aria-label="Find document"
        placeholder="Find a guide, overview or example"
        value={filter}
        onChange={(e) => search(e.target.value)}
      />
      {error ||
        (!rows
          ? 'Loading…'
          : rows
              .filter((r) => (r.topic + ' ' + r.title).toLowerCase().includes(filter.toLowerCase()))
              .map((r) => (
                <a key={r.id} href={url + '?entry=' + encodeURIComponent(r.id)}>
                  <Icon name="article" />
                  <span>
                    {r.title}
                    <small>
                      {r.topic} · {placements.find(([v]) => v === placementFor(r.tags))?.[1]}
                    </small>
                  </span>
                  <small>{r.published ? 'Published' : 'Private'}</small>
                  <Icon name="edit" />
                </a>
              )))}
    </div>
  )
}

function restore(item: Entry) {
  if (!item.design_draft) return item
  const d = JSON.parse(item.design_draft)
  return {
    ...item,
    title: d.title,
    topic: d.topic,
    tags: d.tags,
    body: item.layout_json ? item.body : d.body,
    design_json: d.designJson,
    content_json: JSON.stringify(d.content || {}),
  } as Entry
}
function Editor({ original, directory }: { original: Entry; directory: Row[] }) {
  const [entry, set] = useState(() => {
    const item = restore(original)
    return item.body === '<!--atlas-empty-->' ? { ...item, body: '' } : item
  })
  const [design, draw] = useState<Design>(() => designOf(entry))
  const [active, select] = useState(original.id === 'new' ? 'main' : '')
  const [preview, view] = useState(false)
  const [edge, dock] = useState(() => {
    const saved = localStorage.getItem(dockKey)
    return saved && edges.includes(saved) ? saved : 'Bottom'
  })
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = bar.current!
    const observer = new ResizeObserver(() =>
      node.parentElement?.style.setProperty('--bar-height', node.offsetHeight + 'px'),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const [busy, wait] = useState(false)
  const [destination, navigate] = useState('')
  useEffect(() => {
    if (destination) location.assign(destination)
  }, [destination])
  const [dirty, mark] = useState(false)
  const [staged, stage] = useState(!!original.design_draft)
  const [removed, undo] = useState<{ part: Part; i: number }>()
  const paper = useRef<HTMLDivElement>(null)
  const drag = useRef('')
  const role = placementFor(entry.tags)
  const values: Values = JSON.parse(entry.content_json || '{}')
  const blocks = readBlocks(entry.layout_json)
  const parts = design.parts
  function update(change: Partial<Entry>) {
    mark(true)
    set((e) => ({ ...e, ...change }))
  }
  function change(patch: Partial<Design>) {
    mark(true)
    draw((d) => ({ ...d, ...patch }))
  }
  function insert(kind: Part['kind'] | 'restore', target?: DropPoint) {
    const part: Part | undefined =
      kind === 'restore'
        ? removed?.part
        : { id: crypto.randomUUID(), kind, value: '', color: 'lemon' }
    if (!part) return
    const next = [...parts]
    const at = parts.findIndex((p) => p.id === active)
    const index = target?.index ?? (kind === 'restore' ? removed!.i : at < 0 ? next.length : at + 1)
    if (target?.pair !== undefined) next[target.pair] = { ...next[target.pair], half: true }
    next.splice(index, 0, target ? { ...part, half: target.pair !== undefined } : part)
    if (kind === 'restore') undo(undefined)
    change({ parts: next })
    select(part.id)
    requestAnimationFrame(() =>
      document.getElementById('part-' + part.id)?.scrollIntoView({ block: 'center' }),
    )
  }
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= parts.length || from === to) return
    const next = [...parts]
    const [part] = next.splice(from, 1)
    next.splice(to, 0, part)
    change({ parts: next })
  }
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const guides = directory.filter(
    (r) => key(r.topic) === key(entry.topic) && placementFor(r.tags) === 'guide',
  )
  async function go(href: string) {
    if (busy || destination) return
    const saved = dirty ? await save(false, true) : entry.id
    if (!saved) return
    if (role === 'guide' && saved !== 'new')
      sessionStorage.setItem('atlas-guide:' + key(entry.topic), saved)
    navigate(href)
  }
  async function save(publish: boolean, switching = false): Promise<string | undefined> {
    if (busy) return
    const title = entry.title.trim() || (switching ? 'Untitled guide' : '')
    if (!title || !entry.topic.trim()) {
      toast.error('Add a title and topic.')
      return
    }
    const designJson = JSON.stringify(design)
    if (designJson.length > 2000000 || entry.body.length > 200000 || entry.tags.length > 300)
      return void toast.error('Page is too large. Reduce image sizes, text or tags.')
    if (publish) {
      const invalid = parts.find((p) =>
        p.kind === 'body'
          ? !entry.body.trim() && parts.length === 1 && !design.notes.length
          : p.kind === 'link' || p.kind === 'video'
            ? !webLink(p.value)
            : !['layout', 'divider'].includes(p.kind) && !p.value.trim(),
      )
      if (invalid) {
        view(false)
        select(invalid.id)
        return void toast.error('Complete the selected section before publishing.')
      }
    }
    const fresh = entry.id === 'new'
    wait(true)
    try {
      const result = await api<Entry>(
        '/library' + (fresh ? '' : '/' + encodeURIComponent(entry.id)),
        fresh ? 'POST' : 'PUT',
        {
          section: 'directory',
          title,
          topic: entry.topic.trim(),
          tags: entry.tags,
          body: entry.layout_id ? '' : entry.body || '<!--atlas-empty-->',
          ...(entry.layout_id ? { layoutId: entry.layout_id, content: values } : {}),
          designJson,
          stageOnly: !publish,
          published: publish,
        },
      )
      if (result.design_json !== designJson && !result.design_draft)
        throw Error('The backend needs the documentation update. Reload after restarting it.')
      if (fresh) history.replaceState(null, '', url + '?entry=' + result.id)
      set({
        ...entry,
        id: result.id,
        published: result.published,
        title,
        topic: entry.topic.trim(),
      })
      mark(false)
      stage(!publish)
      if (publish) {
        view(true)
        select('')
      }
      if (!switching) toast.success(publish ? 'Published to documentation' : 'Private draft saved')
      return result.id
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      wait(false)
    }
  }
  const draft = {
    ...entry,
    title: entry.title.trim() || 'Untitled guide',
    topic: entry.topic.trim() || 'Untitled topic',
    updated_at: '9999-01-01T00:00:00Z',
  }
  const live =
    role === 'guide'
      ? '/?entry=' + encodeURIComponent(entry.id)
      : '/?topic=' +
        encodeURIComponent(entry.topic) +
        '&tab=' +
        (role === 'atlas:examples' ? 'Examples' : 'Overview')
  return (
    <div className="designer" data-dock={preview ? undefined : edge}>
      <div ref={bar} className="design-bar">
        <a href={url} aria-label="All documents">
          <Icon name="arrow_back" />
        </a>
        <strong>Page designer</strong>
        <small role="status">
          {dirty
            ? 'Unsaved changes'
            : staged
              ? 'Draft saved'
              : entry.published
                ? 'Published'
                : 'Private'}
        </small>
        {entry.published && !dirty && !staged && (
          <a href={live} target="_blank" rel="noopener">
            View live <Icon name="open_in_new" />
          </a>
        )}
        <button onClick={() => view(!preview)}>
          <Icon name={preview ? 'draw' : 'visibility'} />
          {preview ? 'Edit page' : 'Visitor preview'}
        </button>
        <button disabled={busy} onClick={() => save(false)}>
          Save draft
        </button>
        <button disabled={busy} className="design-primary" onClick={() => save(true)}>
          <Icon name="publish" />
          Publish
        </button>
      </div>
      <div inert={busy}>
        {!preview && (
          <div className="design-settings">
            <input
              aria-label="Document title"
              placeholder="Document title"
              maxLength={180}
              value={entry.title}
              onChange={(e) => update({ title: e.target.value })}
            />
            <input
              aria-label="Document topic"
              list="topics"
              maxLength={80}
              value={entry.topic}
              onChange={(e) => update({ topic: e.target.value })}
            />
            <datalist id="topics">
              {topics.map((t) => (
                <option key={t.name} value={t.name} />
              ))}
            </datalist>
            <Choice
              label="Page placement"
              options={placements}
              value={role}
              onChange={(v) =>
                update({
                  tags: [v === 'guide' ? '' : v, pageTags(entry.tags)].filter(Boolean).join(','),
                })
              }
            />
            {role === 'guide' && guides.length > 0 && (
              <Choice
                label="Switch guide"
                value={entry.id}
                options={[
                  ...guides.map((r) => [r.id, r.title] as [string, string]),
                  ['new', 'New guide'],
                ]}
                onChange={(v) =>
                  go(
                    url +
                      '?entry=' +
                      encodeURIComponent(v) +
                      (v === 'new'
                        ? '&topic=' + encodeURIComponent(entry.topic) + '&tab=Guides'
                        : ''),
                  )
                }
              />
            )}
          </div>
        )}
        <Docs
          designer={{ home: url, go }}
          draft={draft}
          titleField={
            !preview && role === 'guide' ? (
              <input
                aria-label="Inline page heading"
                maxLength={180}
                placeholder="Untitled guide"
                value={entry.title}
                onChange={(e) => update({ title: e.target.value })}
              />
            ) : null
          }
        >
          <div ref={paper} className={'design-sheet ' + (preview ? '' : 'editing')}>
            <Canvas
              entry={draft}
              design={design}
              overlay={
                !preview ? (
                  <div className="float-layer">
                    <Stickies notes={design.notes} change={(notes) => change({ notes })} />
                  </div>
                ) : undefined
              }
              edit={
                preview
                  ? undefined
                  : (p, i, node) => {
                      const selected = active === p.id
                      const patch = (fields: Partial<Part>) =>
                        change({
                          parts: parts.map((part) => (p === part ? { ...part, ...fields } : part)),
                        })
                      const layout = blocks.find((b) => b.id === p.refId)
                      const value =
                        p.kind === 'body' ? entry.body : layout ? values[layout.id] || '' : p.value
                      const type = (v: string) =>
                        p.kind === 'body'
                          ? update({ body: v })
                          : layout
                            ? update({
                                content_json: JSON.stringify({ ...values, [layout.id]: v }),
                              })
                            : patch({ value: v })
                      return (
                        <div
                          id={'part-' + p.id}
                          className={'design-part ' + (selected ? 'selected' : '')}
                          onDragOver={(e) => {
                            if (drag.current) e.preventDefault()
                          }}
                          onDrop={(e) => {
                            if (drag.current) {
                              e.preventDefault()
                              move(
                                parts.findIndex((a) => a.id === drag.current),
                                i,
                              )
                              drag.current = ''
                            }
                          }}
                        >
                          <div className="part-tools">
                            <button
                              draggable
                              onDragStart={(e) => {
                                drag.current = p.id
                                e.dataTransfer.setData('text/plain', p.id)
                              }}
                              onDragEnd={() => (drag.current = '')}
                              aria-label="Drag section"
                            >
                              <Icon name="drag_indicator" />
                            </button>
                            <button onClick={() => select(selected ? '' : p.id)}>
                              <Icon name={selected ? 'check' : 'edit'} />
                              {selected ? 'Done' : 'Edit'}
                            </button>
                            <button title="Move up" disabled={!i} onClick={() => move(i, i - 1)}>
                              <Icon name="arrow_upward" />
                            </button>
                            <button
                              title="Move down"
                              disabled={i === parts.length - 1}
                              onClick={() => move(i, i + 1)}
                            >
                              <Icon name="arrow_downward" />
                            </button>
                            <button
                              title={p.half ? 'Full width' : 'Half width'}
                              onClick={() => patch({ half: !p.half })}
                            >
                              <Icon name={p.half ? 'width_full' : 'view_column'} />
                            </button>
                            {!layout && p.kind !== 'body' && (
                              <button
                                title="Remove section"
                                onClick={() => {
                                  undo({ part: p, i })
                                  change({ parts: parts.filter((x) => x !== p) })
                                  select('')
                                }}
                              >
                                <Icon name="delete" />
                              </button>
                            )}
                          </div>
                          {!selected ? (
                            <div
                              className="part-read"
                              onClick={(e) => {
                                if (!(e.target as HTMLElement).closest('a,button,summary,video'))
                                  select(p.id)
                              }}
                            >
                              {node}
                            </div>
                          ) : (
                            <div className="part-form">
                              {p.kind === 'body' || p.kind === 'text' ? (
                                <Rich
                                  value={value}
                                  change={type}
                                  placeholder="Write here or type / for commands"
                                />
                              ) : p.kind === 'image' ? (
                                <>
                                  <PicturePicker
                                    replace={!!value}
                                    onPick={(pic) => patch({ value: pic.src, label: pic.alt })}
                                  />
                                  {value && (
                                    <input
                                      aria-label="Caption"
                                      value={p.label}
                                      onChange={(e) => patch({ label: e.target.value })}
                                    />
                                  )}
                                </>
                              ) : p.kind === 'link' || p.kind === 'video' ? (
                                <>
                                  <input
                                    placeholder={
                                      p.kind === 'video'
                                        ? 'YouTube, Vimeo or HTTPS video URL'
                                        : 'https://'
                                    }
                                    aria-label="Reference URL"
                                    value={value}
                                    onChange={(e) => type(e.target.value)}
                                  />
                                  <input
                                    placeholder="Display title"
                                    value={p.label || ''}
                                    onChange={(e) => patch({ label: e.target.value })}
                                  />
                                </>
                              ) : p.kind === 'divider' || layout?.type === 'divider' ? null : (
                                <>
                                  {p.kind === 'code' && (
                                    <input
                                      placeholder="Language"
                                      value={p.label || ''}
                                      onChange={(e) => patch({ label: e.target.value })}
                                    />
                                  )}
                                  {p.kind === 'sticky' && (
                                    <div className="swatches">
                                      {(['lemon', 'mint', 'rose', 'sky'] as const).map((color) => (
                                        <button
                                          key={color}
                                          aria-label={color}
                                          aria-pressed={color === p.color}
                                          className={color}
                                          onClick={() => patch({ color })}
                                        />
                                      ))}
                                    </div>
                                  )}
                                  <textarea
                                    aria-label="Section content"
                                    rows={p.kind === 'heading' ? 1 : 3}
                                    value={value}
                                    placeholder={layout?.label || 'Add ' + p.kind}
                                    onChange={(e) => type(e.target.value)}
                                  />
                                </>
                              )}
                              {p.kind !== 'body' && p.kind !== 'text' && node}
                            </div>
                          )}
                        </div>
                      )
                    }
              }
            />
          </div>
        </Docs>
        {!preview && (
          <Toolbar
            edge={edge}
            move={(value) => {
              dock(value)
              localStorage.setItem(dockKey, value)
            }}
          >
            <div className="insert-tools">
              {tools.map(([kind, icon, label]) => (
                <ToolButton
                  key={kind}
                  paper={paper}
                  label={label}
                  icon={icon}
                  place={(target) => insert(kind, target)}
                />
              ))}
              {removed && (
                <ToolButton
                  label="Restore"
                  icon="undo"
                  paper={paper}
                  place={(target) => insert('restore', target)}
                />
              )}
              <div className="note-tools">
                <StickyPad paper={paper} add={(n) => change({ notes: [...design.notes, n] })} />
              </div>
            </div>
          </Toolbar>
        )}
      </div>
    </div>
  )
}
