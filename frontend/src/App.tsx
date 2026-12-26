import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Search,
  PanelLeft,
  BookOpen,
  NotebookPen,
  TerminalSquare,
  Lock,
  Sun,
  Moon,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  Clock3,
  Globe2,
  Maximize2,
  Minimize2,
  Link2,
  Check,
  Plus,
  PanelsTopLeft,
  LogOut,
  PenLine,
  UserRound,
  GitBranch,
  Database,
  Coffee,
  Box,
  Leaf,
  Terminal,
  Boxes,
  FileText,
  GitMerge,
  ArrowUp,
  Menu,
  ALargeSmall,
  MoreHorizontal,
} from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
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
import { Palette, Digest, useIndex } from './Search'
import { Button, Modal } from './components/ui'
const Writer = lazy(() => import('./Writer'))
const Studio = lazy(() => import('./Studio'))
const topics: Record<string, [typeof GitBranch, string]> = {
  Git: [GitBranch, '#ef6847'],
  Docker: [Box, '#3187e9'],
  Java: [Coffee, '#d18a24'],
  PostgreSQL: [Database, '#497ccc'],
  'Spring Boot': [Leaf, '#52a66d'],
  Linux: [Terminal, '#8591a7'],
  Gradle: [Boxes, '#22a29b'],
  GitLab: [GitMerge, '#eb8447'],
}
function Topic({ topic }: { topic: string }) {
  const [Icon, color] = Object.hasOwn(topics, topic) ? topics[topic] : [FileText, 'var(--accent)']
  return <Icon style={{ color }} />
}
function Login({ close, done }: { close: () => void; done: () => void }) {
  const [error, E] = useState('')
  return (
    <Modal title="Admin sign in" close={close}>
      <form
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
        {error && <p role="alert">{error}</p>}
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
const url = () => new URLSearchParams(location.search)
type View = 'search' | 'login' | 'new' | 'edit' | 'studio' | null
export default function App() {
  const [owner, O] = useState<boolean | null>(null),
    [rows, R] = useState<Row[]>([]),
    [entry, X] = useState<Entry>(),
    [query, Q] = useState(url),
    [rev, reload] = useState(0)
  const [view, V] = useState<View>(null),
    [focus, F] = useState(false),
    [drawer, W] = useState(false),
    [collapsed, C] = useState(false),
    [saved, S] = useState(false)
  const [dark, D] = useState(localStorage.theme === 'dark'),
    [large, L] = useState(localStorage.size === 'large'),
    [message, M] = useState(''),
    [error, E] = useState(''),
    [loaded, H] = useState(false)
  const [target, T] = useState<Section>('directory')
  const s = query.get('section') as Section
  const section: Section = owner && sections.includes(s) ? s : 'directory'
  const term = query.get('digest')
  const path = endpoint(!!owner)
  const index = useIndex(rows, !!owner, view === 'search' || !!term)
  const list = rows
    .filter((r) => r.section === section && (!saved || r.bookmarked))
    .sort((a, b) => a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title))
  const last = localStorage['atlas-' + path + section]
  const id =
    query.get('entry') ||
    list.find((r) => r.id === last)?.id ||
    list.find((r) => r.id === 'doc-0')?.id ||
    list[0]?.id
  const selected = list.find((r) => r.id === id)
  const pos = list.findIndex((r) => r.id === id)
  const item = entry?.id === id && selected ? entry : undefined
  const toggle = () => F((f) => !f)
  const open = (v: View) => {
    V(v)
    W(false)
  }
  function select(next: Section, key?: string) {
    W(false)
    S(false)
    if (!owner && next !== 'directory') {
      T(next)
      open('login')
      return
    }
    route(next, key)
  }
  useEffect(() => {
    const read = () => {
      Q(url())
      W(false)
    }
    window.addEventListener('atlas-route', read)
    window.addEventListener('popstate', read)
    api<{ authenticated: boolean }>('/auth/me')
      .then((x) => O(x.authenticated))
      .catch((e) => E(e.message))
    return () => {
      window.removeEventListener('atlas-route', read)
      window.removeEventListener('popstate', read)
    }
  }, [])
  useEffect(() => {
    if (owner === null) return
    let ok = true
    api<Row[]>(path)
      .then((items) => {
        if (ok) {
          R(items)
          H(true)
          E('')
        }
      })
      .catch((e) => E(e.message))
    return () => {
      ok = false
    }
  }, [owner, rev])
  useEffect(() => {
    if (!selected || term) return
    let ok = true
    api<Entry>(path + '/' + id)
      .then((x) => {
        if (ok) {
          X(x)
          E('')
          localStorage['atlas-' + path + section] = x.id
        }
      })
      .catch((e) => {
        if (ok) E(e.message)
      })
    return () => {
      ok = false
    }
  }, [id, path, term, rows])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.theme = dark ? 'dark' : 'light'
    localStorage.size = large ? 'large' : 'normal'
  }, [dark, large])
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => M(''), 2300)
      return () => clearTimeout(t)
    }
  }, [message])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !view) {
        W(false)
        F(false)
      }
      if (!e.metaKey && !e.ctrlKey) return
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!view || view === 'search') open(view ? null : 'search')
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
      M(updated.bookmarked ? 'Bookmark added' : 'Bookmark removed')
      if (saved && !updated.bookmarked) route(section)
    } catch (e) {
      M((e as Error).message)
    }
  }
  const sidebar = (
    <>
      <div className="brand">
        <svg viewBox="0 0 34 34" fill="none">
          <path fill="currentColor" d="M15 3a2.3 2.3 0 0 1 4 0l14 26h-8L17 13 9 29H1Z" />
          <path fill="currentColor" d="m17 19 5 10H12Z" />
        </svg>
        AxiomAtlas
      </div>
      <button className="search" onClick={() => open('search')}>
        <Search />
        Search<kbd>{navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
      <nav>
        {sections.map((x, i) => {
          const Icon = [BookOpen, NotebookPen, TerminalSquare][i]
          return (
            <button
              key={x}
              className={section === x && !term ? 'selected' : ''}
              onClick={() => select(x)}
            >
              {section === x && !term && <motion.span layoutId="tab" className="tab" />}
              <Icon />
              {names[x]}
              {!owner && i > 0 ? <Lock className="ml-auto tiny" /> : null}
            </button>
          )
        })}
      </nav>
      <div className="side-label">
        <small>
          {saved ? 'Saved pages' : section === 'directory' ? 'Lessons' : names[section]}
        </small>
        {owner && (
          <button
            title="Show bookmarks"
            className={saved ? 'current' : ''}
            onClick={() => {
              S(!saved)
              route(section)
            }}
          >
            <Bookmark />
          </button>
        )}
      </div>
      <div className="lessons">
        {list.map((r) => (
          <button
            key={r.id}
            title={r.title}
            className={id === r.id && !term ? 'reading' : ''}
            onClick={() => route(section, r.id)}
          >
            <Topic topic={r.topic} />
            <span>
              <small>{r.topic}</small>
              {r.title}
            </span>
            {r.bookmarked && <Bookmark className="tiny" />}
          </button>
        ))}
        {loaded && !list.length && <p>{saved ? 'No bookmarks yet.' : 'No pages yet.'}</p>}
      </div>
      {owner && (
        <div className="admin">
          <Button onClick={() => open('new')}>
            <Plus />
            New page
          </Button>
          <Button variant="ghost" onClick={() => open('studio')}>
            <PanelsTopLeft />
            Template Studio
          </Button>
        </div>
      )}
      <div className="account">
        <button
          onClick={async () => {
            if (owner) {
              try {
                await api('/auth/logout', 'POST')
                location.replace('/')
              } catch (e) {
                M((e as Error).message)
              }
            } else {
              T(section)
              open('login')
            }
          }}
        >
          {owner ? <LogOut /> : <UserRound />}
          {owner ? 'Sign out' : 'Admin sign in'}
        </button>
        <button title="Switch theme" onClick={() => D(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </div>
    </>
  )
  return (
    <div
      className={
        'app ' + (focus ? 'focus ' : '') + (collapsed ? 'collapsed ' : '') + (large ? 'large' : '')
      }
    >
      {!focus && !collapsed && <aside className="sidebar desktop">{sidebar}</aside>}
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
        <header className="topbar backdrop-blur-md">
          <Button
            variant="ghost"
            className="desktop"
            title="Toggle sidebar"
            onClick={() => C(!collapsed)}
          >
            <PanelLeft />
          </Button>
          <Button variant="ghost" className="phone" title="Menu" onClick={() => W(true)}>
            <Menu />
          </Button>
          <div className="crumb">
            <button onClick={() => select(section)}>{names[section]}</button>
            {(term || item) && (
              <>
                <ChevronRight />
                <span>{term || item?.topic}</span>
              </>
            )}
          </div>
          <div className="actions">
            {owner && item && !term && (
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
            {item && !term && (
              <>
                <Button
                  variant="ghost"
                  title="Copy page link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        location.origin +
                          '/?section=' +
                          section +
                          '&entry=' +
                          encodeURIComponent(id),
                      )
                      M('Link copied')
                    } catch {
                      M('Clipboard unavailable')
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
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="ghost" title="Reading settings">
                  <MoreHorizontal />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="popover" align="end">
                  <DropdownMenu.Item onSelect={() => L(!large)}>
                    <ALargeSmall />
                    {large ? 'Normal text' : 'Larger text'}
                  </DropdownMenu.Item>
                  <DropdownMenu.Item onSelect={() => D(!dark)}>
                    <Moon />
                    {dark ? 'Light' : 'Dark'} theme
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>
        {focus && (
          <Button className="exit" variant="outline" onClick={toggle} title="Exit focus">
            <Minimize2 />
          </Button>
        )}
        <div className="workspace">
          {error ? (
            <div role="alert">
              {error} <button onClick={() => location.reload()}>Retry</button>
            </div>
          ) : term ? (
            <Digest term={term} index={index} rows={rows} owner={!!owner} />
          ) : item ? (
            <article key={item.id}>
              <div className="topic">
                <button onClick={() => route(section, undefined, item.topic)}>
                  <Topic topic={item.topic} />
                  {item.topic}
                </button>
              </div>
              <h1>{item.title}</h1>
              <div className="meta">
                <Clock3 />
                {Math.max(1, Math.ceil(item.body.split(/\s+/).length / 200))} min read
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
                {item.layout_json ? (
                  <Blocks
                    blocks={readBlocks(item.layout_json)}
                    values={JSON.parse(item.content_json || '{}')}
                  />
                ) : (
                  <Markdown
                    body={item.body}
                    graph={id === 'doc-0' && item.title === 'Reading commit history'}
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
                'Loading…'
              )}
            </div>
          )}
          {item && !term && !focus && <Outline key={'outline-' + item.id} entry={item} />}
        </div>
      </main>
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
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
      {view === 'search' && (
        <Palette rows={rows} index={index} owner={!!owner} close={() => V(null)} />
      )}
      <Suspense fallback={<div className="toast">Opening…</div>}>
        {owner && (view === 'new' || view === 'edit') && (
          <Writer
            initial={section}
            topic={item?.topic || ''}
            entry={view === 'edit' ? item : undefined}
            focus={focus}
            toggle={toggle}
            close={() => V(null)}
            done={(s, key) => {
              V(null)
              S(false)
              reload((v) => v + 1)
              route(s, key)
              M(key ? 'Page saved' : 'Page deleted')
            }}
          />
        )}
        {owner && view === 'studio' && <Studio section={section} close={() => V(null)} />}
      </Suspense>
    </div>
  )
}
