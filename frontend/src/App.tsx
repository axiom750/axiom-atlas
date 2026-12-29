import { topics } from './topics'
import { ThemeSwitch } from './Theme'
import { Loader } from './components/Loader'
import { Canvas, Icon } from './Canvas'
import type { LeaveRef } from './Writer'
const Notebook = lazy(() => import('./Notebook'))
import { cleanText } from './api'
import { BookHeart, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Layers3, ChevronsDownUp, ChevronsUpDown, LayoutTemplate, SquarePen } from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useEffectEvent,
  useState,
  useRef,
  startTransition,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Search,
  PanelLeft,
  BookOpen,
  NotebookPen,
  TerminalSquare,
  Lock,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  Clock3,
  Globe2,
  Maximize2,
  Minimize2,
  Link2,
  LogOut,
  PenLine,
  UserRound,
  Database,
  Terminal,
  FileText,
  ArrowUp,
  Menu,
  ALargeSmall,
} from 'lucide-react'
import {
  names,
  sections,
  api,
  route,
  endpoint,
  tags,
  readBlocks,
  type Entry,
  type Section,
  type Row,
} from './api'
import { Markdown, Blocks } from './Reading'
import { Palette, Digest } from './Search'
import { Button, Modal } from './components/ui'
const Writer = lazy(() => import('./Writer'))
const Studio = lazy(() => import('./Studio'))
const topicIcons = new Map(topics.map(({ name, icon }) => [name, icon]))
topicIcons.set('Linux', Terminal)
topicIcons.set('PostgreSQL', Database)
function Topic({ topic }: { topic: string }) {
  const Icon = topicIcons.get(topic) ?? FileText
  return <Icon />
}
function Login({ close, done }: { close: () => void; done: () => void }) {
  const E = toast.error
  return (
    <Modal title="Admin sign in" kind="sign-in" close={close}>
      <form
        noValidate
        className="login"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          try {
            await api(
              '/auth/login',
              'POST',
              new URLSearchParams({
                username: String(f.get('username')),
                password: String(f.get('password')),
              }),
            )
            done()
          } catch (e) {
            E((e as Error).message)
          }
        }}
      >
        <label>
          Username
          <input name="username" autoComplete="username" defaultValue="admin" required />
        </label>
        <label>
          Password
          <input
            autoFocus
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>

        <Button type="submit">Sign in</Button>
      </form>
    </Modal>
  )
}
function Outline({ entry }: { entry: Entry }) {
  const [heads, H] = useState<HTMLElement[]>([]),
    [active, A] = useState(0)
  useEffect(() => {
    const list = Array.from(
      document.querySelectorAll<HTMLElement>('.article-body :is(h1,h2,h3,h4,h5,h6)'),
    )
    H(list)
    function scroll() {
      A(window.scrollY < 60 ? 0 : list.filter((h) => h.getBoundingClientRect().top < 155).length)
    }
    scroll()
    window.addEventListener('scroll', scroll)
    return () => window.removeEventListener('scroll', scroll)
  }, [entry])
  return (
    <aside className="outline-nav">
      <small>On this page</small>
      {[null, ...heads].map((h, i) => (
        <button
          key={i}
          className={i === active ? 'current' : ''}
          onClick={() =>
            h
              ? h.scrollIntoView({ behavior: 'smooth' })
              : window.scrollTo({ top: 0, behavior: 'smooth' })
          }
        >
          {h ? h.textContent : 'Overview'}
        </button>
      ))}
      <button className="top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <ArrowUp />
        Back to top
      </button>
    </aside>
  )
}
function pageList(
  rows: Row[],
  section: Section,
  saved: boolean,
  query: URLSearchParams,
  path: string,
) {
  const list = rows
    .filter((r) => r.section === section && (!saved || r.bookmarked))
    .sort((a, b) =>
      section === 'notes'
        ? b.diary!.page - a.diary!.page
        : a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title),
    )
  const last = localStorage['atlas-' + path + section]
  const id =
    query.get('entry') ||
    list.find((r) => r.id === last)?.id ||
    list.find((r) => r.id === 'doc-0')?.id ||
    list[0]?.id
  return { list, id }
}
const url = () => new URLSearchParams(location.search)
type View = 'home' | 'search' | 'login' | 'new' | 'edit' | 'studio' | null
function WorkspaceHome({
  rows,
  select,
}: {
  rows: Row[]
  select: (section: Section, id?: string) => void
}) {
  const recent = [...rows].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
  const resume = sections.flatMap((s) =>
    rows.filter((r) => r.section === s && r.id === localStorage['atlas-/library' + s]),
  )
  const groups: [string, Row[]][] = [
    ['Continue studying', resume],
    ['Recently updated', recent.slice(0, 6)],
    ['Bookmarks', recent.filter((r) => r.bookmarked)],
    [
      'Documentation drafts',
      recent.filter((r) => r.section === 'directory' && (!r.published || r.has_draft)),
    ],
    ['Diary', recent.filter((r) => r.diary).slice(0, 5)],
  ]
  return (
    <div className="workspace-home">
      <small>PERSONAL LIBRARY</small>
      <h1>Study desk</h1>
      <div className="quick-links">
        <button onClick={() => select('notes')}>
          <Icon name="edit_note" />
          Open diary
        </button>
        <a href="/admin/design?entry=new">
          <Icon name="post_add" />
          Design a guide
        </a>
      </div>
      <div className="desk-grid">
        {groups.map(([name, group], i) => (
          <section key={name} className={'desk-panel desk-' + i}>
            <h2>
              <Icon
                name={(['auto_stories', 'history', 'bookmark', 'draft', 'edit_note'] as const)[i]}
              />
              {name}
            </h2>
            {!group.length && (
              <small>
                {
                  [
                    'Open a page to pick up where you left off.',
                    'Your edits will appear here.',
                    'Bookmark a page to keep it close.',
                    'No unpublished changes.',
                    'Your latest diary entries will appear here.',
                  ][i]
                }
              </small>
            )}
            {group.map((r) => {
              const content = (
                <>
                  <strong>{r.title}</strong>
                  <small>
                    {r.topic} · {new Date(r.updated_at).toLocaleDateString()}
                  </small>
                </>
              )
              return name === 'Documentation drafts' ? (
                <a key={r.id} href={'/admin/design?entry=' + encodeURIComponent(r.id)}>
                  {content}
                </a>
              ) : (
                <button key={r.id} onClick={() => select(r.section, r.id)}>
                  {content}
                </button>
              )
            })}
          </section>
        ))}
      </div>
    </div>
  )
}
export default function App() {
  const [owner, O] = useState<boolean | null>(null),
    [rows, R] = useState<Row[]>([]),
    [entry, X] = useState<Entry>(),
    [query, Q] = useState(url)
  const leave: LeaveRef = useRef(null)
  const [session, resetSession] = useState(0)
  const [searching, search] = useState(false)
  const [template, loadTemplate] = useState<import('./api').Layout>()
  const [view, V] = useState<View>(null),
    [focus, F] = useState(false),
    [drawer, W] = useState(false),
    [saved, S] = useState(false)
  const [collapsed, collapse] = useState(() => localStorage.getItem('atlas.collapsed') === 'true')
  const [width, resize] = useState(() =>
    Math.max(235, Math.min(380, Number(localStorage.getItem('atlas.rail')) || 264)),
  )
  useEffect(() => {
    localStorage.setItem('atlas.collapsed', String(collapsed))
  }, [collapsed])
  useEffect(() => {
    const timer = setTimeout(() => localStorage.setItem('atlas.rail', String(width)), 160)
    return () => clearTimeout(timer)
  }, [width])
  const [large, L] = useState(localStorage.size === 'large'),
    [error, E] = useState(''),
    [loaded, H] = useState(false)
  const [target, T] = useState<Section>('directory')
  const s = query.get('section') as Section
  const section: Section = owner && sections.includes(s) ? s : 'directory'
  const term = query.get('digest')
  const path = endpoint(!!owner)
  const { list, id } = pageList(rows, section, saved, query, path)
  const selected = list.find((r) => r.id === id)
  const pos = list.findIndex((r) => r.id === id)
  const item = entry?.id === id && selected ? entry : undefined
  const toggle = () => F((f) => !f)
  const composing = view === 'home' || view === 'new' || view === 'edit' || view === 'studio'
  const notebook =
    view !== 'home' &&
    view !== 'studio' &&
    owner &&
    section === 'notes' &&
    !term &&
    (view === 'new' || !!item?.diary || (loaded && !id && !saved))
  const navigate = (run: () => void) => (leave.current ? leave.current(run) : run())
  function finish() {
    leave.current = null
    V(null)
    loadTemplate(undefined)
    resetSession((n) => n + 1)
  }
  const pending = useRef<AbortController | null>(null)
  const [opening, setOpening] = useState<{ id: string; section: Section } | null>(null)
  const open = (v: View) => {
    setOpening(null)
    pending.current?.abort()
    W(false)
    if (v === 'search') {
      search(true)
      return
    }
    navigate(() => {
      finish()
      V(v)
      window.scrollTo(0, 0)
    })
  }
  function select(next: Section, key?: string) {
    W(false)
    if (!owner && next !== 'directory') {
      T(next)
      open('login')
      return
    }
    route(next, key, undefined, false)
  }
  function savedNote(page: Entry) {
    X(page)
    R((old) => [page, ...old.filter((r) => r.id !== page.id)])
    V(null)
    S(false)
    const params = new URLSearchParams({ section: 'notes', entry: page.id })
    history.replaceState(null, '', '/admin?' + params)
    Q(params)
    localStorage['atlas-/librarynotes'] = page.id
  }
  function complete(section: Section, page?: Entry) {
    pending.current?.abort()
    const params = new URLSearchParams({ section })
    if (page) params.set('entry', page.id)
    const rest = rows.filter((row) => row.id !== (page?.id || id))
    R(page ? [page, ...rest] : rest)
    X(page)
    finish()
    S(false)
    history.pushState(null, '', '/admin?' + params)
    Q(params)
    toast.success(page ? 'Page saved' : 'Page deleted')
  }
  // Keep the current page mounted while the destination loads, including during rapid clicks.
  const visit = useEffectEvent(async (event: Event) => {
    pending.current?.abort()
    const c = new AbortController()
    pending.current = c
    const push = event.type === 'atlas-route'
    const detail = (event as CustomEvent).detail
    const params: URLSearchParams = push ? detail.query : url()
    if (!push && leave.current) history.replaceState(null, '', '/admin?' + query)
    const next = params.get('section') as Section
    const section = sections.includes(next) ? next : 'directory'
    const filter = push ? (detail.bookmarks ?? (params.has('entry') && saved)) : false
    const { id, list } = pageList(rows, section, filter, params, path)
    const sameDiary = section === 'notes' && entry?.id === id && notebook
    setOpening({ id, section })
    const fetchPage = !sameDiary && !params.has('digest') && list.some((r) => r.id === id)
    try {
      const [page] = await Promise.all([
        fetchPage
          ? api<Entry>(path + '/' + encodeURIComponent(id), 'GET', undefined, c.signal)
          : undefined,
        section === 'notes' ? import('./Notebook') : undefined,
      ])
      if (c.signal.aborted) return
      navigate(() => {
        if (c.signal.aborted) return
        if (push) history.pushState(null, '', '/admin?' + params)
        else history.replaceState(null, '', '/admin?' + params)
        startTransition(() => {
          finish()
          S(filter)
          Q(params)
          if (page) X(page)
          E('')
          W(false)
        })
      })
    } catch (error) {
      if (!c.signal.aborted) toast.error((error as Error).message)
    } finally {
      if (pending.current === c) setOpening(null)
    }
  })
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [session])
  useEffect(() => {
    const read = (event: Event) => {
      void visit(event)
    }
    window.addEventListener('atlas-route', read)
    window.addEventListener('popstate', read)
    const auth = new AbortController()
    api<{ authenticated: boolean }>('/auth/me', 'GET', undefined, auth.signal)
      .then((x) => {
        if (!auth.signal.aborted) O(x.authenticated)
      })
      .catch((e) => {
        if (!auth.signal.aborted) E(e.message)
      })
    return () => {
      auth.abort()
      pending.current?.abort()
      window.removeEventListener('atlas-route', read)
      window.removeEventListener('popstate', read)
    }
  }, [])
  useEffect(() => {
    if (!owner) return
    const ctrl = new AbortController()
    if (section === 'notes' && !term) void import('./Notebook').catch(() => {})
    api<Row[]>(path, 'GET', undefined, ctrl.signal)
      .then((items) => {
        if (!ctrl.signal.aborted) {
          R(items)
          H(true)
          E('')
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) E(e.message)
      })
    return () => {
      ctrl.abort()
    }
  }, [owner])
  useEffect(() => {
    if (!selected || term) return
    if (entry?.id === id) {
      localStorage['atlas-' + path + section] = id
      return
    }
    const ctrl = new AbortController()
    api<Entry>(path + '/' + encodeURIComponent(id), 'GET', undefined, ctrl.signal)
      .then((x) => {
        if (!ctrl.signal.aborted) {
          X(x)
          E('')
          localStorage['atlas-' + path + section] = x.id
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) E(e.message)
      })
    return () => {
      ctrl.abort()
    }
  }, [id, path, term, rows])
  useEffect(() => {
    localStorage.size = large ? 'large' : 'normal'
  }, [large])
  useEffect(() => {
    if (error) toast.error(error)
  }, [error])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !view) {
        W(false)
        F(false)
      }
      if (!e.metaKey && !e.ctrlKey) return
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault()
        search((v) => !v)
      }
      if (e.code === 'Backslash') {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  async function bookmark() {
    if (!item) return
    if (!owner) {
      T(section)
      open('login')
      return
    }
    try {
      const updated = await api<Entry>(
        '/library/' + item.id + '/bookmark?enabled=' + !item.bookmarked,
        'PUT',
      )
      X(updated)
      R((old) => old.map((r) => (r.id === id ? { ...r, bookmarked: updated.bookmarked } : r)))
      toast.success(updated.bookmarked ? 'Bookmark added' : 'Bookmark removed')
      if (saved && !updated.bookmarked) route(section, list.find((r) => r.id !== id)?.id)
    } catch (e) {
      toast.error((e as Error).message)
    }
  }
  const nextPage = rows.reduce((max, row) => Math.max(max, row.diary?.page || 0), 0) + 1
  const groups = new Map<string, Row[]>()
  for (const r of list) {
    if (!groups.has(r.topic)) groups.set(r.topic, [])
    groups.get(r.topic)!.push(r)
  }
  const [pinned, pin] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem('atlas.pins.v1') || '[]')
      return Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : []
    } catch {
      return []
    }
  })
  const [folded, fold] = useState(new Set<string>())
  const topicKey = (topic: string) => section + '/' + topic
  const allClosed = [...groups.keys()].every((t) => folded.has(topicKey(t)))
  function toggleTopics(keys: string[], hide: boolean) {
    fold((previous) => {
      const next = new Set(previous)
      for (const name of keys) hide ? next.add(topicKey(name)) : next.delete(topicKey(name))
      return next
    })
  }
  useEffect(() => {
    if (selected) toggleTopics([selected.topic], false)
  }, [section, id, selected?.topic])
  useEffect(() => {
    if (!selected || term) return
    const frame = requestAnimationFrame(() => {
      document
        .querySelectorAll<HTMLElement>('.lessons .reading')
        .forEach((el) => el.scrollIntoView({ block: 'nearest' }))
    })
    return () => cancelAnimationFrame(frame)
  }, [id, drawer, collapsed, focus, selected?.topic, term])
  if (owner === null)
    return error ? (
      <section className="startup-error" role="alert">
        <p>{error}</p>
        <button onClick={() => location.reload()}>Retry</button>
      </section>
    ) : (
      <Loader page />
    )
  if (!owner) return <Login close={() => location.replace('/')} done={() => O(true)} />
  function follow(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return
    const href = e.currentTarget.href
    e.preventDefault()
    navigate(() => location.assign(href))
  }
  const sidebar = (
    <>
      <div className="brand">
        <div className="atlas-symbol">
          <Layers3 />
        </div>
        <span>AxiomAtlas</span>
        {owner && (
          <Button title="New page" variant="ghost" onClick={() => open('new')}>
            <SquarePen />
          </Button>
        )}
      </div>
      <button className="search" onClick={() => open('search')}>
        <Search />
        Search library
        <kbd>{navigator.platform.includes('Mac') ? 'Cmd K' : 'Ctrl K'}</kbd>
      </button>
      <nav>
        <button className={view === 'home' ? 'selected' : ''} onClick={() => open('home')}>
          <Icon name="space_dashboard" />
          Study desk
        </button>
        {sections.map((x, i) => {
          const Icon = [BookOpen, NotebookPen, TerminalSquare, BookHeart][i]
          return (
            <button
              key={x}
              className={view !== 'home' && section === x ? 'selected' : ''}
              aria-busy={opening?.section === x || undefined}
              onClick={() => select(x)}
            >
              <Icon />
              <span>{names[x]}</span>
              {!owner && i > 0 ? (
                <Lock className="ml-auto tiny" />
              ) : (
                <span className="nav-count" aria-hidden="true">
                  {rows.filter((r) => r.section === x).length}
                </span>
              )}
            </button>
          )
        })}
      </nav>
      <div className="side-label">
        <small>
          {saved ? 'Saved pages' : section === 'directory' ? 'Lessons' : names[section]}
        </small>
        <div>
          {owner && (
            <Button
              variant="ghost"
              title={saved ? 'Show all pages' : 'Show bookmarks'}
              className={saved ? 'current' : ''}
              onClick={() => {
                route(section, undefined, undefined, !saved)
              }}
            >
              <Bookmark fill={saved ? 'currentColor' : 'none'} />
            </Button>
          )}
          {groups.size > 0 && (
            <Button
              variant="ghost"
              title={allClosed ? 'Expand topics' : 'Collapse topics'}
              onClick={() => toggleTopics([...groups.keys()], !allClosed)}
            >
              {allClosed ? <ChevronsUpDown /> : <ChevronsDownUp />}
            </Button>
          )}
        </div>
      </div>
      <div className="lessons">
        {[...groups]
          .sort(
            ([a], [b]) =>
              Number(pinned.includes(topicKey(b))) - Number(pinned.includes(topicKey(a))),
          )
          .map(([topic, pages]) => {
            const pinnedHere = pinned.includes(topicKey(topic))
            const foldedTopic = folded.has(topicKey(topic))
            return (
              <section className="topic-group" key={topic}>
                <div className="topic-line">
                  <button
                    className="topic-heading"
                    aria-expanded={!foldedTopic}
                    onClick={() => toggleTopics([topic], !foldedTopic)}
                  >
                    <Topic topic={topic} />
                    <span>{topic}</span>
                    <ChevronRight className="tiny" />
                  </button>
                  <button
                    className="topic-pin"
                    aria-label={(pinnedHere ? 'Unpin ' : 'Pin ') + topic}
                    aria-pressed={pinnedHere}
                    onClick={() => {
                      const list = pinnedHere
                        ? pinned.filter((t) => t !== topicKey(topic))
                        : [...pinned, topicKey(topic)]
                      pin(list)
                      localStorage.setItem('atlas.pins.v1', JSON.stringify(list))
                    }}
                  >
                    <Icon name="push_pin" />
                  </button>
                </div>
                {!foldedTopic && (
                  <div className="page-tree">
                    {pages.map((r) => {
                      const active = id === r.id && !term
                      return (
                        <button
                          key={r.id}
                          className={active ? 'reading' : ''}
                          aria-current={active ? 'page' : undefined}
                          aria-busy={opening?.id === r.id || undefined}
                          onClick={() => route(section, r.id)}
                        >
                          <span>
                            {r.diary && (
                              <small className="diary-number">
                                Page {String(r.diary.page).padStart(2, '0')} · {r.diary.date}
                              </small>
                            )}
                            {r.title}
                          </span>
                          {r.bookmarked && <Bookmark className="tiny" fill="currentColor" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </section>
            )
          })}
        {loaded && !list.length && <p>{saved ? 'No bookmarks yet.' : 'No pages yet.'}</p>}
      </div>
      {owner && (
        <div className="admin">
          <a className="public-link" href="/admin/design" onClick={follow}>
            <Icon name="dashboard_customize" />
            Design docs
          </a>
          <a
            className="public-link visit-docs"
            aria-label="View documentation"
            title="View documentation in a new tab"
            href="/"
            target="_blank"
            rel="noopener"
          >
            <Globe2 className="badge-icon" />
          </a>
          {section === 'notes' ? (
            <Button onClick={() => open('new')}>
              <Plus />
              New diary page
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => open('studio')}>
              <LayoutTemplate className="badge-icon" />
              Template Studio
            </Button>
          )}
        </div>
      )}
      <div className="account">
        {owner && (
          <div className="profile">
            <div>
              <UserRound />
            </div>
            <span>Admin</span>
          </div>
        )}
        <button
          onClick={async () => {
            if (owner) {
              navigate(async () => {
                try {
                  await api('/auth/logout', 'POST')
                  location.replace('/')
                } catch (e) {
                  toast.error((e as Error).message)
                }
              })
            } else {
              T(section)
              open('login')
            }
          }}
        >
          {owner ? <LogOut /> : <UserRound />}
          {owner ? <span className="sr-only">Sign out</span> : 'Admin sign in'}
        </button>
        <ThemeSwitch />
      </div>
    </>
  )
  return (
    <div
      style={{ '--rail': width + 'px' } as React.CSSProperties}
      className={
        'app ' + (focus ? 'focus ' : '') + (collapsed ? 'collapsed ' : '') + (large ? 'large' : '')
      }
    >
      {!focus && !collapsed && (
        <aside className="sidebar desktop">
          {sidebar}
          <div
            className="resize-sidebar"
            role="separator"
            aria-label="Sidebar width"
            aria-orientation="vertical"
            aria-valuenow={width}
            aria-valuemin={235}
            aria-valuemax={380}
            tabIndex={0}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(Math.max(235, Math.min(380, Math.round(e.clientX))))
            }}
            onKeyDown={(e) => {
              if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault()
                resize(Math.max(235, Math.min(380, width + (e.key === 'ArrowRight' ? 5 : -5))))
              }
            }}
          />
        </aside>
      )}
      <AnimatePresence>
        {drawer && (
          <>
            <div className="overlay" onClick={() => W(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="sidebar mobile"
            >
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <main>
        {opening && (
          <div className="workspace-pending">
            <Loader />
          </div>
        )}
        <header className="topbar backdrop-blur-md">
          <Button
            variant="ghost"
            className="desktop"
            title="Toggle sidebar"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </Button>
          <Button variant="ghost" className="phone" title="Menu" onClick={() => W(true)}>
            <Menu />
          </Button>
          <div className="crumb">
            {view === 'home' ? (
              <span>Study desk</span>
            ) : (
              <button onClick={() => select(section)}>{names[section]}</button>
            )}
            {view !== 'home' && (term || item) && (
              <>
                <ChevronRight />
                <span>{term || item?.topic}</span>
              </>
            )}
          </div>
          <div className="actions">
            {notebook && list.length > 0 && (
              <div className="journal-links">
                <button
                  aria-label="Previous diary page"
                  disabled={!list[pos + 1]}
                  onClick={() => select('notes', list[pos + 1].id)}
                >
                  <ChevronLeft />
                </button>
                <input
                  aria-label="Jump to diary date"
                  type="date"
                  value={item?.diary?.date || ''}
                  onChange={(e) => {
                    const page = list.find((r) => r.diary?.date === e.target.value)
                    if (page) select('notes', page.id)
                    else toast.info('No diary entry for this date.')
                  }}
                />
                <button
                  aria-label="Next diary page"
                  disabled={!list[pos - 1]}
                  onClick={() => select('notes', list[pos - 1].id)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
            {item && section === 'directory' && !term && !composing && (
              <a
                className="design-link"
                href={'/admin/design?entry=' + encodeURIComponent(item.id)}
              >
                <Icon name="draw" />
                {item.design_draft ? 'Resume draft' : 'Design page'}
              </a>
            )}
            {owner && item && !term && !notebook && !composing && (
              <Button variant="ghost" onClick={() => open('edit')}>
                <PenLine />
                Edit
              </Button>
            )}
            {(collapsed || !owner) && (
              <Button
                variant="ghost"
                title="Search knowledge"
                className="quick"
                onClick={() => open('search')}
              >
                <Search />
              </Button>
            )}
            {item && !term && !composing && (
              <>
                <Button
                  variant="ghost"
                  title="Copy page link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        location.origin +
                          (item.published ? '/?section=' : '/admin?section=') +
                          section +
                          '&entry=' +
                          encodeURIComponent(id),
                      )
                      toast.success('Link copied')
                    } catch {
                      toast.error('Clipboard unavailable')
                    }
                  }}
                >
                  <Link2 />
                </Button>
                <Button
                  variant="ghost"
                  title={item.bookmarked ? 'Remove bookmark' : 'Bookmark'}
                  onClick={bookmark}
                >
                  <Bookmark fill={item.bookmarked ? 'currentColor' : 'none'} />
                </Button>
              </>
            )}
            <Button variant="ghost" title="Focus mode (Ctrl + \)" onClick={toggle}>
              <Maximize2 />
            </Button>
            <Button
              variant="ghost"
              title={large ? 'Normal text' : 'Larger text'}
              onClick={() => L(!large)}
            >
              <ALargeSmall />
            </Button>
            {collapsed && !focus && (
              <div className="desktop">
                <ThemeSwitch />
              </div>
            )}
          </div>
        </header>
        {focus && (
          <Button className="exit" variant="outline" onClick={toggle} title="Exit focus">
            <Minimize2 />
          </Button>
        )}
        <div
          className={
            'workspace ' +
            (composing ? 'composing' : '') +
            (section === 'notes' && !term && !view ? ' diary-view' : '')
          }
        >
          {view === 'home' ? (
            <WorkspaceHome rows={rows} select={select} />
          ) : notebook || composing ? (
            <Suspense fallback={<Loader />}>
              {notebook ? (
                <Notebook
                  key={session}
                  leave={leave}
                  entry={view === 'new' ? undefined : item}
                  nextPage={nextPage}
                  saved={savedNote}
                  deleted={() => complete('notes')}
                />
              ) : view === 'studio' ? (
                <Studio
                  leave={leave}
                  section={template?.section || section}
                  initial={template}
                  close={finish}
                />
              ) : (
                <Writer
                  leave={leave}
                  initial={section}
                  topic={item?.topic || ''}
                  entry={view === 'edit' ? item : undefined}
                  close={finish}
                  done={complete}
                />
              )}
            </Suspense>
          ) : (
            <>
              {error ? (
                <div>
                  <button onClick={() => location.reload()}>Retry loading library</button>
                </div>
              ) : term ? (
                loaded ? (
                  <Digest key={term} term={term} rows={rows} />
                ) : (
                  <Loader />
                )
              ) : item ? (
                <article className="library-article" key={item.id}>
                  <div className="topic">
                    <button onClick={() => route(section, undefined, item.topic)}>
                      <Topic topic={item.topic} />
                      {item.topic}
                    </button>
                  </div>
                  <h1>{item.title}</h1>
                  <div className="meta">
                    <Clock3 />
                    {Math.max(1, Math.ceil(cleanText(item.body).split(/\s+/).length / 200))} min
                    read
                    <i />
                    {item.published ? (
                      <>
                        <Globe2 />
                        Public lesson
                      </>
                    ) : (
                      <>
                        <Lock />
                        Private
                      </>
                    )}
                    {tags(item).map((t) => (
                      <button key={t} onClick={() => route(section, undefined, t)}>
                        #{t}
                      </button>
                    ))}
                  </div>
                  <div className="article-body prose">
                    {item.design_json ? (
                      <Canvas entry={item} />
                    ) : item.layout_json ? (
                      <Blocks
                        blocks={readBlocks(item.layout_json)}
                        values={JSON.parse(item.content_json || '{}')}
                      />
                    ) : (
                      <Markdown
                        body={item.body}
                        graph={
                          id === 'doc-0' &&
                          item.title === 'Reading commit history' &&
                          !item.body.includes('](data:image/')
                        }
                      />
                    )}
                  </div>
                  <div className="pager">
                    {[list[pos - 1], list[pos + 1]].map((r, i) =>
                      r ? (
                        <button key={r.id} onClick={() => route(section, r.id)}>
                          {!i && <ChevronLeft />}
                          <span>
                            <small>{i ? 'Next' : 'Previous'}</small>
                            {r.title}
                          </span>
                          {!!i && <ChevronRight />}
                        </button>
                      ) : (
                        <span key={i} />
                      ),
                    )}
                  </div>
                </article>
              ) : (
                <div>
                  {loaded && !selected ? (
                    <>
                      <h2>{id ? 'Page unavailable' : 'No pages here yet'}</h2>
                      <Button
                        onClick={() =>
                          id || saved ? select(section) : owner ? open('new') : select('directory')
                        }
                      >
                        {id || saved ? 'View all' : 'New page'}
                      </Button>
                    </>
                  ) : (
                    <Loader />
                  )}
                </div>
              )}
              {item && !term && !focus && !item.diary && (
                <Outline key={'outline-' + item.id} entry={item} />
              )}
            </>
          )}
        </div>
      </main>

      {view === 'login' && (
        <Login
          close={() => V(null)}
          done={() => {
            O(true)
            V(null)
            if (target !== section) route(target)
          }}
        />
      )}
      {searching && (
        <Palette
          chooseTemplate={(layout) =>
            navigate(() => {
              finish()
              loadTemplate(layout)
              V('studio')
              W(false)
            })
          }
          rows={rows}
          owner={!!owner}
          close={() => search(false)}
        />
      )}
    </div>
  )
}
