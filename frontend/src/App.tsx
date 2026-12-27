import { Canvas } from './Canvas'
import type { LeaveRef } from './Writer'
const Notebook = lazy(() => import('./Notebook'))
import { cleanText } from './api'
import { BookHeart, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Layers3, ChevronsDownUp, ChevronsUpDown, LayoutTemplate, SquarePen } from 'lucide-react'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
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
  const E = toast.error
  return (
    <Modal title="Admin sign in" close={close}>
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
const url = () => new URLSearchParams(location.search)
type View = 'search' | 'login' | 'new' | 'edit' | 'studio' | null
export default function App() {
  const [owner, O] = useState<boolean | null>(null),
    [rows, R] = useState<Row[]>([]),
    [entry, X] = useState<Entry>(),
    [query, Q] = useState(url),
    [rev, reload] = useState(0)
  const leave: LeaveRef = useRef(null)
  const [session, resetSession] = useState(0)
  const [searching, search] = useState(false)
  const [view, V] = useState<View>(null),
    [focus, F] = useState(false),
    [drawer, W] = useState(false),
    [collapsed, C] = useState(false),
    [saved, S] = useState(false)
  const [dark, D] = useState(localStorage.theme === 'dark'),
    [large, L] = useState(localStorage.size === 'large'),
    [error, E] = useState(''),
    [loaded, H] = useState(false)
  const [target, T] = useState<Section>('directory')
  const s = query.get('section') as Section
  const section: Section = owner && sections.includes(s) ? s : 'directory'
  const term = query.get('digest')
  const path = endpoint(!!owner)
  const index = useIndex(rows, !!owner, searching || !!term)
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
  const selected = list.find((r) => r.id === id)
  const pos = list.findIndex((r) => r.id === id)
  const item = entry?.id === id && selected ? entry : undefined
  const toggle = () => F((f) => !f)
  const composing = view === 'new' || view === 'edit' || view === 'studio'
  const notebook =
    owner &&
    section === 'notes' &&
    !term &&
    (view === 'new' || !!item?.diary || (loaded && !id && !saved))
  const navigate = (run: () => void) => (leave.current ? leave.current(run) : run())
  function finish() {
    leave.current = null
    V(null)
    resetSession((n) => n + 1)
  }
  const open = (v: View) => {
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
    navigate(() => {
      leave.current = null
      S(false)
      route(next, key)
    })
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
  const activeUrl = useRef(location.href)
  activeUrl.current = location.origin + '/admin?' + query.toString()
  useEffect(() => {
    const read = () => {
      const next = location.href
      if (leave.current) history.replaceState(null, '', activeUrl.current)
      navigate(() => {
        history.replaceState(null, '', next)
        finish()
        Q(url())
        W(false)
      })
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
    if (!owner) return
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
      if (saved && !updated.bookmarked) route(section)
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
  if (owner === null) return <div className="loading">{error || 'Loading workspace…'}</div>
  if (!owner) return <Login close={() => location.replace('/')} done={() => O(true)} />
  const sidebar = (
    <>
      <div className="brand">
        <div className="atlas-symbol">
          <Layers3 />
        </div>
        <span>
          Axiom<span>Atlas</span>
        </span>
        {owner && (
          <Button title="New page" variant="ghost" onClick={() => open('new')}>
            <SquarePen />
          </Button>
        )}
      </div>
      <button className="search" onClick={() => open('search')}>
        <Search />
        Search library<kbd>{navigator.platform.includes('Mac') ? 'Cmd K' : 'Ctrl K'}</kbd>
      </button>
      <nav>
        {sections.map((x, i) => {
          const Icon = [BookOpen, NotebookPen, TerminalSquare, BookHeart][i]
          return (
            <button key={x} className={section === x ? 'selected' : ''} onClick={() => select(x)}>
              {section === x && (
                <motion.span layoutId="tab" className="tab" transition={{ duration: 0.16 }} />
              )}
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
                navigate(() => {
                  leave.current = null
                  S(!saved)
                  route(section)
                })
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
        {[...groups].map(([topic, pages]) => {
          const foldedTopic = folded.has(topicKey(topic))
          return (
            <section className="topic-group" key={topic}>
              <button
                className="topic-heading"
                aria-expanded={!foldedTopic}
                onClick={() => toggleTopics([topic], !foldedTopic)}
              >
                <Topic topic={topic} />
                <span>{topic}</span>
                <ChevronRight className="tiny" />
              </button>
              {!foldedTopic && (
                <div className="page-tree">
                  {pages.map((r) => {
                    const active = id === r.id && !term
                    return (
                      <button
                        key={r.id}
                        className={active ? 'reading' : ''}
                        aria-current={active ? 'page' : undefined}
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
          <a className="public-link" href="/admin/design">
            <span className="material-symbols-rounded">dashboard_customize</span>Design docs
          </a>
          <a className="public-link" href="/" target="_blank" rel="noopener">
            <Globe2 className="badge-icon" />
            View documentation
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
            <span>
              Admin<small>Personal workspace</small>
            </span>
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
        <button aria-label="Switch theme" onClick={() => D(!dark)}>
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
            {item && section === 'directory' && !term && !composing && (
              <a
                className="design-link"
                href={'/admin/design?entry=' + encodeURIComponent(item.id)}
              >
                <span className="material-symbols-rounded">draw</span>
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
        <div className={'workspace ' + (composing ? 'composing' : '')}>
          {notebook || composing ? (
            <Suspense fallback={<div className="loading">Opening…</div>}>
              {notebook ? (
                <Notebook
                  key={session}
                  leave={leave}
                  entry={view === 'new' ? undefined : item}
                  nextPage={nextPage}
                  saved={savedNote}
                  deleted={() => {
                    finish()
                    X(undefined)
                    R((old) => old.filter((r) => r.id !== id))
                    route('notes')
                    toast.success('Page deleted')
                  }}
                />
              ) : view === 'studio' ? (
                <Studio leave={leave} section={section} close={finish} />
              ) : (
                <Writer
                  leave={leave}
                  initial={section}
                  topic={item?.topic || ''}
                  entry={view === 'edit' ? item : undefined}
                  close={finish}
                  done={(s, key) => {
                    finish()
                    S(false)
                    reload((v) => v + 1)
                    route(s, key)
                    toast.success(key ? 'Page saved' : 'Page deleted')
                  }}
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
                    'Loading…'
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
        <Palette rows={rows} index={index} owner={!!owner} close={() => search(false)} />
      )}
    </div>
  )
}
