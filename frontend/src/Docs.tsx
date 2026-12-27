import { useEffect, useState } from 'react'
import { Command } from 'cmdk'
import {
  Search,
  Sun,
  Moon,
  ArrowRight,
  ChevronRight,
  Maximize2,
  Minimize2,
  BookOpen,
} from 'lucide-react'
import { Canvas, Icon } from './Canvas'
import { api, readBlocks, type Row, type Entry } from './api'
import { catalog, key, placementFor } from './topics'
import { Markdown, Blocks, Code } from './Reading'
import { Modal } from './components/ui'
import './docs.css'

function routes(home: string) {
  return {
    topicUrl: (name: string) => home + '?topic=' + encodeURIComponent(name),
    entryUrl: (id: string) => home + '?entry=' + encodeURIComponent(id),
  }
}
function Lesson({ row }: { row: Row }) {
  const [entry, set] = useState<Entry>()
  const [error, fail] = useState('')
  useEffect(() => {
    let active = true
    api<Entry>('/learn/' + encodeURIComponent(row.id))
      .then((x) => {
        if (active) set(x)
      })
      .catch((e) => {
        if (active) fail(e.message)
      })
    return () => {
      active = false
    }
  }, [row.id])
  if (!entry) return <p role="status">{error || 'Loading…'}</p>
  if (entry.design_json) return <Canvas entry={entry} />
  return (
    <div className="prose">
      {entry.layout_json ? (
        <Blocks
          blocks={readBlocks(entry.layout_json)}
          values={JSON.parse(entry.content_json || '{}')}
        />
      ) : (
        <Markdown
          body={entry.body}
          graph={
            entry.id === 'doc-0' &&
            entry.title === 'Reading commit history' &&
            !entry.body.includes('](data:image/')
          }
        />
      )}
    </div>
  )
}
function Finder({
  rows,
  initial,
  close,
  home,
  go,
}: {
  rows: Row[]
  initial: string
  close: () => void
  home: string
  go: (href: string) => void
}) {
  const { topicUrl, entryUrl } = routes(home)
  const [q, set] = useState(initial)
  const [results, show] = useState(rows)
  const [error, fail] = useState(false)
  useEffect(() => {
    const c = new AbortController()
    fail(false)
    if (!q.trim()) {
      show(rows)
      return
    }
    show(rows.filter((r) => key(r.title + ' ' + r.topic).includes(key(q))))
    const timer = setTimeout(
      () =>
        api<Row[]>('/learn?q=' + encodeURIComponent(q.trim()), 'GET', undefined, c.signal)
          .then(show)
          .catch(() => {
            if (!c.signal.aborted) fail(true)
          }),
      150,
    )
    return () => {
      clearTimeout(timer)
      c.abort()
    }
  }, [q, rows])
  return (
    <Modal title="Search documentation" kind="palette" close={close}>
      <Command loop shouldFilter={false}>
        <div className="query">
          <Search />
          <Command.Input
            autoFocus
            maxLength={200}
            value={q}
            onValueChange={set}
            placeholder="Search topics and guides…"
          />
          <kbd>Esc</kbd>
        </div>
        <Command.List>
          <Command.Empty>No matches</Command.Empty>
          {catalog(rows)
            .filter((t) => key(t.name).includes(key(q)))
            .map((t) => (
              <Command.Item
                key={t.name}
                value={'topic:' + t.name}
                onSelect={() => go(topicUrl(t.name))}
              >
                <t.icon />
                {t.name}
              </Command.Item>
            ))}
          {error ? (
            <p>Search failed. Please retry.</p>
          ) : (
            results.map((r) => (
              <Command.Item key={r.id} value={'guide:' + r.id} onSelect={() => go(entryUrl(r.id))}>
                <BookOpen />
                {r.title} <small>{r.topic}</small>
              </Command.Item>
            ))
          )}
        </Command.List>
      </Command>
    </Modal>
  )
}
export default function Docs({
  draft,
  children,
  titleField,
  designer,
}: {
  designer?: { home: string; go: (href: string) => void }
  draft?: Entry
  children?: React.ReactNode
  titleField?: React.ReactNode
} = {}) {
  const home = designer?.home || '/'
  const { topicUrl, entryUrl } = routes(home)
  const params = new URLSearchParams(location.search)
  const [feed, set] = useState<Row[]>([])
  const rows = draft ? [draft, ...feed.filter((r) => r.id !== draft.id)] : feed
  const [status, message] = useState('Loading documentation…')
  const [dark, theme] = useState(localStorage.theme === 'dark')
  const [search, find] = useState<string | null>(null)
  const [focus, expand] = useState(false)
  useEffect(() => {
    api<Row[]>('/learn')
      .then((data) => {
        set(data)
        message('')
      })
      .catch((e) => message(e.message))
    function keyboard(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        find('')
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault()
        expand((f) => !f)
      }
      if (e.key === 'Escape') expand(false)
    }
    function concept(e: Event) {
      find((e as CustomEvent<string>).detail)
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('docs-search', concept)
    return () => {
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('docs-search', concept)
    }
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.theme = dark ? 'dark' : 'light'
  }, [dark])
  const topics = catalog(rows)
  const role = draft && placementFor(draft.tags)
  const id = draft ? (role === 'guide' ? draft.id : null) : params.get('entry')
  const lesson = rows.find((r) => r.id === id)
  const name = draft ? draft.topic : id ? lesson?.topic : params.get('topic')
  const topic = topics.find((t) => key(t.name) === key(name || ''))
  const pages = rows.filter((r) => key(r.topic) === key(name || ''))
  const latest = (role: string) =>
    pages
      .filter((r) => placementFor(r.tags) === role)
      .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0]
  const overview = latest('atlas:overview')
  const examples = latest('atlas:examples')
  const guides = pages.filter((r) => r !== overview && r !== examples)
  const tab = draft
    ? role === 'atlas:examples'
      ? 'Examples'
      : 'Overview'
    : params.get('tab') || 'Overview'
  const current =
    lesson || (tab === 'Overview' ? overview : tab === 'Examples' ? examples : undefined)
  useEffect(() => {
    document.title = (lesson?.title || topic?.name || 'Documentation') + ' · AxiomAtlas'
  }, [lesson, topic])
  return (
    <div
      className="docs"
      onClick={(e) => {
        if (
          !designer ||
          e.defaultPrevented ||
          e.button !== 0 ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey ||
          e.altKey
        )
          return
        const link = (e.target as Element).closest('a')
        const href = link?.getAttribute('href')
        if (!link || !href || !(href === home || href.startsWith(home + '?'))) return
        e.preventDefault()
        if (!link.hasAttribute('aria-current')) designer.go(href)
      }}
    >
      <div className="doc-top">
        <div className="doc-wrap">
          <a href={home}>
            <Icon name="stacks" />
            AxiomAtlas <span>Docs</span>
          </a>
          <button aria-label="Search documentation" onClick={() => find('')}>
            <Search />
            <span>Search documentation</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button aria-label="Switch theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </div>
      {!id && !name ? (
        <>
          <div className="doc-hero">
            <div className="doc-wrap">
              <div>
                <small>DEVELOPER LIBRARY</small>
                <h1>Documentation</h1>
                <p>Explore the stack, from your first line of Java to your next deployment.</p>
              </div>
              <svg aria-hidden="true" viewBox="0 0 360 200" fill="none">
                {Array.from({ length: 12 }, (_, i) => (
                  <path
                    key={i}
                    transform={'translate(0 ' + i * 8 + ')'}
                    d="M38 58 180 2 322 58 180 114Z"
                    stroke={i % 4 === 0 ? '#acffad' : '#54c9aa'}
                    opacity={1 - i * 0.052}
                    fill="#054435"
                    fillOpacity=".19"
                  />
                ))}
              </svg>
            </div>
          </div>
          <div className="doc-wrap doc-home">
            <h2>Browse by topic</h2>
            <div className="doc-grid">
              {topics.map((t) => (
                <a key={t.name} href={topicUrl(t.name)}>
                  <div>
                    <i style={{ color: t.color }}>
                      <t.icon />
                    </i>
                    <h3>{t.name}</h3>
                    <Icon name="north_east" />
                  </div>
                  <p>{t.intro}</p>
                </a>
              ))}
            </div>
            {status && <p role="status">{status}</p>}
          </div>
        </>
      ) : !topic ? (
        <div className="doc-wrap doc-home">
          <h2>{status || 'Page unavailable'}</h2>
          <a href={home}>Browse all topics</a>
        </div>
      ) : (
        <div className={'doc-wrap doc-view ' + (focus ? 'doc-focus' : '')}>
          {!focus && (
            <aside aria-label="Topics">
              <a href={home}>All topics</a>
              {topics.map((t) => (
                <a
                  key={t.name}
                  href={topicUrl(t.name)}
                  aria-current={topic === t ? 'page' : undefined}
                >
                  <t.icon />
                  {t.name}
                </a>
              ))}
            </aside>
          )}
          <article>
            <div className="crumb">
              <a href={home}>Documentation</a>
              <ChevronRight />
              <a href={topicUrl(topic.name)}>{topic.name}</a>
              <button aria-label="Toggle focus mode" onClick={() => expand(!focus)}>
                {focus ? <Minimize2 /> : <Maximize2 />}
              </button>
            </div>
            <h1>
              <i style={{ color: topic.color }}>
                <topic.icon />
              </i>
              {titleField || lesson?.title || topic.name}
            </h1>
            <div className="doc-tabs">
              {[
                'Overview',
                'Guides',
                ...(designer || examples || topic.sample ? ['Examples'] : []),
              ].map((label) => (
                <a
                  key={label}
                  aria-current={(lesson ? 'Guides' : tab) === label ? 'page' : undefined}
                  href={topicUrl(topic.name) + '&tab=' + label}
                >
                  {label}
                </a>
              ))}
            </div>
            {status ? (
              <p>{status}</p>
            ) : current ? (
              <>
                {draft ? children : <Lesson key={current.id} row={current} />}
                {!lesson && guides.length > 0 && (
                  <a className="doc-next" href={topicUrl(topic.name) + '&tab=Guides'}>
                    Explore guides <ArrowRight />
                  </a>
                )}
              </>
            ) : tab === 'Examples' && topic.sample ? (
              <div className="prose">
                <p>{topic.task}</p>
                <Code
                  text={topic.sample}
                  language={
                    ['Java', 'Spring', 'Spring Boot'].includes(topic.name)
                      ? 'java'
                      : topic.name === 'GitLab'
                        ? 'yaml'
                        : 'bash'
                  }
                />
              </div>
            ) : (
              <>
                {tab !== 'Guides' && <p className="doc-intro">{topic.intro}</p>}
                <h2>{tab === 'Guides' ? 'All guides' : 'Start reading'}</h2>
                {guides.length ? (
                  guides.map((r) => (
                    <a key={r.id} className="doc-next" href={entryUrl(r.id)}>
                      <BookOpen />
                      {r.title}
                      <ArrowRight />
                    </a>
                  ))
                ) : examples || topic.sample ? (
                  <a className="doc-next" href={topicUrl(topic.name) + '&tab=Examples'}>
                    {examples?.title || topic.task}
                    <ArrowRight />
                  </a>
                ) : (
                  overview && (
                    <a className="doc-next" href={topicUrl(topic.name)}>
                      {overview.title}
                      <ArrowRight />
                    </a>
                  )
                )}
              </>
            )}
          </article>
        </div>
      )}
      {search !== null && (
        <Finder
          home={home}
          go={(href) => {
            find(null)
            if (designer) designer.go(href)
            else location.assign(href)
          }}
          initial={search}
          rows={rows}
          close={() => find(null)}
        />
      )}
    </div>
  )
}
