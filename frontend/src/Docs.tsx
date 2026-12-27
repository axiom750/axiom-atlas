import { ReaderTools } from './ReaderTools'
import { ThemeSwitch } from './Theme'
import { Loader } from './components/Loader'
import { useEffect, useState, useRef, useLayoutEffect, useEffectEvent, lazy, Suspense } from 'react'
import { Command } from 'cmdk'
import { Search, ArrowRight, ChevronRight, Maximize2, Minimize2, BookOpen } from 'lucide-react'
import { Canvas, Icon } from './Canvas'
import { api, readBlocks, type Row, type Entry } from './api'
import { catalog, key, placementFor } from './topics'
import { Markdown, Blocks, Code } from './Reading'
import { Modal } from './components/ui'
import { courseHref, courseOrder } from './courses'
import './docs.css'

const CourseReader = lazy(() => import('./CourseReader'))
function routes(home: string) {
  return {
    topicUrl: (name: string) => home + '?topic=' + encodeURIComponent(name),
    entryUrl: (id: string) => home + '?entry=' + encodeURIComponent(id),
  }
}
function Lesson({ row, initial }: { row: Row; initial?: Entry }) {
  const [entry, set] = useState<Entry | undefined>(initial)
  const [error, fail] = useState('')
  useEffect(() => {
    if (initial) {
      set(initial)
      return
    }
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
  }, [row.id, initial])
  if (!entry) return error ? <p role="alert">{error}</p> : <Loader />
  if (entry.design_json)
    return (
      <>
        <ReaderTools />
        <Canvas entry={entry} />
      </>
    )
  return (
    <div className="prose">
      <ReaderTools />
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
  const [{ params, entry }, showPage] = useState<{
    params: URLSearchParams
    entry?: Entry
  }>(() => ({ params: new URLSearchParams(location.search) }))
  const [feed, set] = useState<Row[]>([])
  const rows = draft ? [draft, ...feed.filter((r) => r.id !== draft.id)] : feed
  const [status, message] = useState<string | null>(draft ? '' : null)
  const [feedLoaded, markFeedLoaded] = useState(false)
  const [search, find] = useState<string | null>(null)
  const [focus, expand] = useState(false)
  const readingBuiltInCourse =
    !draft &&
    !params.has('entry') &&
    params.get('tab') === 'Course' &&
    courseOrder.some((topic) => key(topic) === key(params.get('topic') || ''))
  useEffect(() => {
    if (readingBuiltInCourse || feedLoaded) return
    const controller = new AbortController()
    api<Row[]>('/learn', 'GET', undefined, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        set(data)
        markFeedLoaded(true)
        message('')
      })
      .catch((e) => {
        if (!controller.signal.aborted) message(e.message)
      })
    return () => controller.abort()
  }, [readingBuiltInCourse, feedLoaded])
  useEffect(() => {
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

  const topics = catalog(rows)
  const counts = new Map<string, number>()
  for (const r of rows)
    if (placementFor(r.tags) === 'guide')
      counts.set(key(r.topic), (counts.get(key(r.topic)) || 0) + 1)
  function guideCount(name: string) {
    const n = counts.get(key(name)) || 0
    return n === 0 ? 'Overview' : n === 1 ? '1 guide' : n + ' guides'
  }
  function resolve(params: URLSearchParams) {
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
    const cursor = guides.findIndex((r) => r.id === id)
    const tab = draft
      ? role === 'atlas:examples'
        ? 'Examples'
        : 'Overview'
      : params.get('tab') || 'Overview'
    const current =
      lesson || (tab === 'Overview' ? overview : tab === 'Examples' ? examples : undefined)
    return {
      id,
      lesson,
      topic,
      guides,
      cursor,
      tab,
      current,
      overview,
      examples,
      name,
    }
  }
  const { id, lesson, topic, guides, cursor, tab, current, overview, examples, name } =
    resolve(params)
  const hasCourse = !designer && !draft && courseOrder.some((name) => name === topic?.name)
  const showingCourse = hasCourse && !lesson && tab === 'Course'
  const pending = useRef<AbortController | null>(null)
  async function visit(href: string, push = true) {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const target = new URL(href, location.origin)
    const row = resolve(target.searchParams).current
    try {
      const entry = row
        ? await api<Entry>(
            '/learn/' + encodeURIComponent(row.id),
            'GET',
            undefined,
            controller.signal,
          )
        : undefined
      if (controller.signal.aborted) return
      if (push) history.pushState(null, '', href)
      showPage({ params: target.searchParams, entry })
    } catch {
      if (!controller.signal.aborted) location.assign(href)
    }
  }
  const back = useEffectEvent(() => {
    void visit(location.href, false)
  })
  useEffect(() => {
    if (designer || draft) return
    const read = () => back()
    window.addEventListener('popstate', read)
    return () => {
      pending.current?.abort()
      window.removeEventListener('popstate', read)
    }
  }, [!!designer, !!draft])
  useLayoutEffect(() => {
    if (!designer && !draft && !location.hash) window.scrollTo(0, 0)
  }, [params])
  useEffect(() => {
    document.title = (lesson?.title || topic?.name || 'Documentation') + ' · AxiomAtlas'
  }, [lesson, topic])
  return (
    <div
      className="docs"
      onClick={(e) => {
        if (
          (!designer && !!draft) ||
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
        if (
          !link ||
          link.target ||
          link.hasAttribute('download') ||
          !href ||
          !(href === home || href.startsWith(home + '?'))
        )
          return
        e.preventDefault()
        if (designer) {
          if (!link.hasAttribute('aria-current')) designer.go(href)
        } else void visit(href)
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
          {!designer && <ThemeSwitch />}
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
                <a className="course-start" href={courseHref('Java')}>
                  Start with Java <ArrowRight />
                </a>
              </div>
              <svg aria-hidden="true" viewBox="0 0 420 230" fill="none">
                <defs>
                  <linearGradient id="sheet" x2="1" y2="1">
                    <stop stopColor="#a7ffdd" stopOpacity=".4" />
                    <stop offset=".64" stopColor="#2cbaa1" stopOpacity=".12" />
                    <stop offset="1" stopColor="#89ffe5" stopOpacity=".6" />
                  </linearGradient>
                  <pattern id="mesh" width="20" height="20" patternUnits="userSpaceOnUse">
                    <circle cx="5" cy="5" r="1" fill="#a3edcd" opacity=".4" />
                  </pattern>
                </defs>
                <rect width="420" height="230" fill="url(#mesh)" />
                <g stroke="#68d5b5" opacity=".75">
                  <path d="M5 75h55l84 42m171-15 75-37h25M25 165h44l82-41m249 51h-50l-63-32" />
                  <path d="M210 4v222" strokeDasharray="3 6" />
                </g>
                {[2, 1, 0].map((i) => (
                  <g key={i} transform={'translate(0 ' + i * 41 + ')'}>
                    <path d="M58 75 210 7l152 68-152 68Z" fill="#093d37" stroke="#79e2bf" />
                    <path
                      d="M58 75 210 7l152 68-152 68Z"
                      fill="url(#sheet)"
                      stroke={i === 0 ? '#b4fbd5' : '#51b69c'}
                    />
                  </g>
                ))}
                <g stroke="#caf9db" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m184 61-31 14 31 14m52-28 31 14-31 14m-8-42-36 56" />
                </g>
                {[
                  [60, 75],
                  [390, 65],
                  [69, 165],
                  [350, 175],
                  [210, 143],
                ].map(([cx, cy]) => (
                  <g key={cx}>
                    <circle cx={cx} cy={cy} r="8" fill="#91fbc9" opacity=".16" />
                    <circle cx={cx} cy={cy} r="3" fill="#c1ffb4" />
                  </g>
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
                  <small className="doc-total">{guideCount(t.name)}</small>
                </a>
              ))}
            </div>
            {status === null ? <Loader /> : status && <p role="alert">{status}</p>}
            {feed.length > 0 && (
              <section className="recent-docs">
                <h2>Recently updated</h2>
                {feed.slice(0, 5).map((r) => (
                  <a href={entryUrl(r.id)} key={r.id}>
                    <small>{r.topic}</small>
                    <strong>{r.title}</strong>
                    <time dateTime={r.updated_at}>
                      {new Date(r.updated_at).toLocaleDateString()}
                    </time>
                    <Icon name="arrow_forward" />
                  </a>
                ))}
              </section>
            )}
          </div>
        </>
      ) : status === null && !showingCourse ? (
        <Loader />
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
                ...(hasCourse ? ['Course'] : []),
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
            {showingCourse ? (
              <Suspense fallback={<Loader />}>
                <CourseReader topic={topic.name} selected={params.get('lesson')} />
              </Suspense>
            ) : status ? (
              <p>{status}</p>
            ) : current ? (
              <>
                {draft ? (
                  children
                ) : (
                  <Lesson
                    key={current.id}
                    row={current}
                    initial={entry?.id === current.id ? entry : undefined}
                  />
                )}
                {lesson && !draft && cursor >= 0 && (
                  <div className="doc-pager">
                    {[guides[cursor - 1], guides[cursor + 1]].map((r, i) =>
                      r ? (
                        <a key={r.id} href={entryUrl(r.id)}>
                          <small>{i ? 'Next guide' : 'Previous guide'}</small>
                          {r.title}
                        </a>
                      ) : null,
                    )}
                  </div>
                )}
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
                {hasCourse && tab !== 'Guides' && (
                  <a className="course-start" href={courseHref(topic.name)}>
                    Start the {topic.name} course <ArrowRight />
                  </a>
                )}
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
            else void visit(href)
          }}
          initial={search}
          rows={rows}
          close={() => find(null)}
        />
      )}
    </div>
  )
}
