import { ReaderTools } from './ReaderTools'
import { ThemeSwitch } from './Theme'
import { Loader } from './components/Loader'
import { useEffect, useState, useRef, useLayoutEffect, useEffectEvent, useMemo } from 'react'
import { Command } from 'cmdk'
import {
  Search,
  ArrowRight,
  Layers,
  ChevronRight,
  Maximize2,
  Minimize2,
  BookOpen,
} from 'lucide-react'
import { Canvas } from './Canvas'
import { api, readBlocks, type Row, type Entry } from './api'
import { catalog, key, placementFor } from './topics'
import { Markdown, Blocks, Code } from './Reading'
import { Modal } from './components/ui'
import { toast } from 'sonner'
import { courseHref, courseOrder } from './courses'
import { groupTopics, references } from './DocumentationTopics'
import CourseReader, { courses, findCourseLessons } from './CourseReader'
import { TopicOverview, SampleResult } from './TopicOverview'
import { DocumentationNav } from './DocumentationNav'
import './docs.css'

function routes(home: string) {
  return {
    topicUrl: (name: string) => home + '?topic=' + encodeURIComponent(name),
    entryUrl: (id: string) => home + '?entry=' + encodeURIComponent(id),
  }
}
function Lesson({
  row,
  initial,
  outline,
}: {
  row: Row
  initial?: Entry
  outline?: HTMLElement | null
}) {
  const [entry, set] = useState<Entry | undefined>(initial)
  const [error, fail] = useState('')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (initial) {
      set(initial)
      return
    }
    const controller = new AbortController()
    fail('')
    api<Entry>('/learn/' + encodeURIComponent(row.id), 'GET', undefined, controller.signal)
      .then((x) => {
        if (!controller.signal.aborted) set(x)
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message)
      })
    return () => controller.abort()
  }, [row.id, initial, attempt])
  if (!entry)
    return error ? (
      <div className="doc-load-error">
        <p role="alert">{error}</p>
        <button type="button" onClick={() => retry((n) => n + 1)}>
          Retry guide
        </button>
      </div>
    ) : (
      <Loader />
    )
  if (entry.design_json)
    return (
      <>
        <ReaderTools outline={outline} />
        <Canvas entry={entry} />
      </>
    )
  return (
    <div className="prose">
      <ReaderTools outline={outline} />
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
  const courseMatches = home === '/' && q.trim() ? findCourseLessons(q) : []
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
          .then((data) => {
            if (!c.signal.aborted) show(data)
          })
          .catch(() => {
            if (!c.signal.aborted) fail(true)
          }),
      350,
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
          {courseMatches.map(({ title, topic, href }) => (
            <Command.Item key={href} value={'course:' + href} onSelect={() => go(href)}>
              <BookOpen />
              {title} <small>{topic} course</small>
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
  designer?: { home: string; go: (href: string) => void; directory: Row[] }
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
  const [feed, set] = useState<Row[]>(() => designer?.directory.filter((r) => r.published) || [])
  const [refresh, reload] = useState(0)
  const rows = draft ? [draft, ...feed.filter((r) => r.id !== draft.id)] : feed
  const [status, message] = useState<string | null>(draft ? '' : null)
  const [feedLoaded, markFeedLoaded] = useState(false)
  const [search, find] = useState<string | null>(null)
  const [focus, expand] = useState(false)
  const [openingGuide, setOpeningGuide] = useState('')
  const [browseOpen, browse] = useState(false)
  const [wide, setWide] = useState(() => matchMedia('(min-width: 921px)').matches)
  const [courseRail, setCourseRail] = useState<HTMLDivElement | null>(null)
  const [outline, setOutline] = useState<HTMLElement | null>(null)
  const readingBuiltInCourse =
    !draft &&
    !params.has('entry') &&
    params.get('tab') === 'Course' &&
    courseOrder.some((topic) => key(topic) === key(params.get('topic') || ''))
  useEffect(() => {
    const viewport = matchMedia('(min-width: 921px)')
    const sync = () => setWide(viewport.matches)
    viewport.addEventListener('change', sync)
    return () => viewport.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    if (designer || readingBuiltInCourse || feedLoaded) return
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
  }, [readingBuiltInCourse, feedLoaded, refresh, !!designer])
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

  const topics = useMemo(() => catalog(rows), [rows])
  const groups = useMemo(() => groupTopics(topics), [topics])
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
  const subject = courseOrder.find((name) => name === topic?.name)
  const hasCourse = !designer && !draft && !!subject
  const showingCourse = hasCourse && !lesson && tab === 'Course'
  const restore = useRef<number | null>(null)
  const pending = useRef<AbortController | null>(null)
  const readPages = useRef(new Map<string, Entry>())
  function resetFeed() {
    pending.current?.abort()
    setOpeningGuide('')
    readPages.current.clear()
    markFeedLoaded(false)
    reload((n) => n + 1)
    if (status) message(null)
  }
  useEffect(() => {
    if (designer || draft) return
    function invalidate(e: StorageEvent) {
      if (e.key === 'atlas.public.updated') resetFeed()
    }
    window.addEventListener('storage', invalidate)
    return () => window.removeEventListener('storage', invalidate)
  }, [!!designer, !!draft, status])
  useLayoutEffect(() => {
    if (!openingGuide) return
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.public-docs a[href]'),
    ).filter((a) => a.href === openingGuide)
    links.forEach((a) => a.setAttribute('aria-busy', 'true'))
    return () => links.forEach((a) => a.removeAttribute('aria-busy'))
  }, [openingGuide])
  async function visit(href: string, push = true) {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const target = new URL(href, location.origin)
    const row = resolve(target.searchParams).current
    const cached = row && readPages.current.get(row.id)
    setOpeningGuide(row && cached?.updated_at !== row.updated_at ? target.href : '')
    try {
      const entry = row
        ? cached?.updated_at === row.updated_at
          ? cached
          : await api<Entry>(
              '/learn/' + encodeURIComponent(row.id),
              'GET',
              undefined,
              controller.signal,
            )
        : undefined
      if (controller.signal.aborted) return
      if (entry) {
        readPages.current.set(entry.id, entry)
        if (readPages.current.size > 12) {
          const first = readPages.current.keys().next().value
          if (first) readPages.current.delete(first)
        }
      }
      if (push) {
        history.replaceState({ ...history.state, scrollY: window.scrollY }, '')
        history.pushState(null, '', href)
      }
      restore.current = push ? 0 : (history.state?.scrollY ?? 0)
      browse(false)
      showPage({ params: target.searchParams, entry })
    } catch {
      if (controller.signal.aborted) return
      if (push)
        toast.error('Could not open this guide.', {
          action: { label: 'Retry', onClick: () => void visit(href) },
        })
      else showPage({ params: target.searchParams })
    } finally {
      if (pending.current === controller) setOpeningGuide('')
    }
  }
  const back = useEffectEvent(() => {
    if (new URLSearchParams(location.search).toString() !== params.toString()) {
      void visit(location.href, false)
    } else {
      pending.current?.abort()
      setOpeningGuide('')
    }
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
    if (designer || draft || location.hash || restore.current === null) return
    window.scrollTo(0, restore.current)
    restore.current = null
    if (document.activeElement === document.body)
      document.getElementById('doc-content')?.focus({ preventScroll: true })
  }, [params])
  useEffect(() => {
    document.title = (lesson?.title || topic?.name || 'Documentation') + ' · AxiomAtlas'
  }, [lesson, topic])
  return (
    <div
      className={'docs' + (designer ? '' : ' public-docs')}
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
        } else if (link.href !== location.href) void visit(href)
        else {
          pending.current?.abort()
          setOpeningGuide('')
          browse(false)
        }
      }}
    >
      <a className="doc-skip" href="#doc-content">
        Skip to content
      </a>
      {!designer && !focus && (
        <a className="doc-strip" href={courseHref('Java', 'first-program')}>
          Build a study log with Java, Spring Boot and Docker <ArrowRight />
        </a>
      )}
      <header className="doc-top">
        <div className="doc-wrap">
          <a className="doc-brand" href={home}>
            <Layers aria-hidden="true" />
            AxiomAtlas
          </a>
          {!designer && (
            <DocumentationNav
              topics={topics.map((t) => ({ name: t.name, href: topicUrl(t.name) }))}
            />
          )}
          <button className="doc-search" aria-label="Search documentation" onClick={() => find('')}>
            <Search />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          {!designer && <ThemeSwitch />}
        </div>
        {openingGuide && (
          <div className="doc-opening">
            <Loader />
          </div>
        )}
      </header>
      {status && (
        <div className="doc-wrap doc-load-error">
          <button type="button" onClick={resetFeed}>
            Retry loading published guides
          </button>
        </div>
      )}
      {!id && !name ? (
        <main id="doc-content" className="doc-main" tabIndex={-1}>
          <div className="doc-hero">
            <div className="doc-wrap">
              <div>
                <h1>Documentation</h1>
                <p>
                  Learn Java, build a Spring service, and ship it with the tools developers use
                  every day.
                </p>
                <a className="course-start" href={courseHref('Java')}>
                  Start with Java <ArrowRight />
                </a>
              </div>
              <div className="doc-learning-path">
                <h2>Build a study log</h2>
                <a href={courseHref('Java', 'first-program')}>
                  Write your first program <ArrowRight />
                </a>
                <a href={courseHref('Spring Boot', 'first-api')}>
                  Build an HTTP API <ArrowRight />
                </a>
                <a href={courseHref('Docker', 'dockerfile')}>
                  Package the service <ArrowRight />
                </a>
              </div>
            </div>
          </div>
          <div className="doc-wrap doc-home">
            <h2>Browse by topic</h2>
            <div className="doc-directory">
              {groups.map(({ title, items }) => (
                <section className="doc-topic-group" key={title}>
                  <h3>{title}</h3>
                  {items.map((t) => (
                    <a className="doc-topic-link" key={t.name} href={topicUrl(t.name)}>
                      <i style={{ color: t.color }}>
                        <t.icon />
                      </i>
                      <div>
                        <h4>{t.name}</h4>
                        <p>{t.intro}</p>
                      </div>
                      <ArrowRight />
                    </a>
                  ))}
                </section>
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
                    <ArrowRight />
                  </a>
                ))}
              </section>
            )}
          </div>
        </main>
      ) : status === null && !topic ? (
        <main id="doc-content" className="doc-reserved">
          <Loader />
        </main>
      ) : !topic ? (
        <div className="doc-wrap doc-home">
          <h2>{status || 'Page unavailable'}</h2>
          <a href={home}>Browse all topics</a>
        </div>
      ) : (
        <main className={'doc-wrap doc-view' + (focus ? ' doc-focus' : '')}>
          {!focus && (
            <aside className="doc-sidebar" aria-label="Topics">
              <button
                type="button"
                className="doc-browse"
                aria-expanded={browseOpen}
                aria-controls="doc-topic-list"
                onClick={() => browse(!browseOpen)}
              >
                <BookOpen /> Browse topics <ChevronRight />
              </button>
              <nav id="doc-topic-list" className="doc-topic-list" aria-label="All technologies">
                <a href={home}>
                  All topics <ChevronRight />
                </a>
                {groups.map(({ title, items }) => (
                  <details open key={title} className="doc-nav-group">
                    <summary>
                      <ChevronRight />
                      {title}
                    </summary>
                    {items.map((t) => (
                      <div key={t.name} className="doc-nav-item">
                        <a
                          href={
                            showingCourse && courseOrder.some((name) => name === t.name)
                              ? courseHref(t.name)
                              : topicUrl(t.name)
                          }
                          aria-current={topic === t ? 'page' : undefined}
                        >
                          {t.name}
                        </a>
                        {topic === t && showingCourse && wide && (
                          <div ref={setCourseRail} className="course-nav-slot" />
                        )}
                      </div>
                    ))}
                  </details>
                ))}
              </nav>
            </aside>
          )}
          <article id="doc-content" tabIndex={-1}>
            <div className="project-heading">
              <h1>
                <span className="topic-symbol">
                  <topic.icon />
                </span>
                {titleField || lesson?.title || topic.name}
              </h1>
              {hasCourse && !lesson && (
                <span className="lesson-count">{courses[subject].length} lessons</span>
              )}
              <div className="doc-tools">
                {subject && !designer && (
                  <a
                    href={references[subject].href}
                    title={references[subject].label}
                    aria-label={references[subject].label}
                  >
                    <BookOpen />
                  </a>
                )}
                <div ref={setOutline} className="doc-outline-slot" />
                <button
                  aria-label="Toggle focus mode"
                  title="Toggle focus mode"
                  aria-pressed={focus}
                  onClick={() => expand(!focus)}
                >
                  {focus ? <Minimize2 /> : <Maximize2 />}
                </button>
              </div>
            </div>
            <nav className="doc-tabs" aria-label={topic.name + ' documentation'}>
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
                  {label === 'Course'
                    ? 'Learn'
                    : label === 'Examples' && !designer
                      ? 'Samples'
                      : label}
                </a>
              ))}
            </nav>
            <div className="project-content">
              {status && hasCourse && !showingCourse && (
                <p role="status">
                  Published guides are currently unavailable. Built-in lessons are still available.
                </p>
              )}
              {showingCourse ? (
                <CourseReader
                  topic={topic.name}
                  selected={params.get('lesson')}
                  rail={courseRail}
                  outline={outline}
                />
              ) : status === null ? (
                <Loader />
              ) : status && !hasCourse ? (
                <p>{status}</p>
              ) : current ? (
                <>
                  {draft ? (
                    children
                  ) : (
                    <Lesson
                      key={current.id + ':' + current.updated_at}
                      row={current}
                      initial={
                        entry?.id === current.id && entry.updated_at === current.updated_at
                          ? entry
                          : undefined
                      }
                      outline={outline}
                    />
                  )}
                  {lesson && !draft && cursor >= 0 && guides.length > 1 && (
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
                  <ReaderTools outline={outline} key={topic.name} />
                  <h2>{topic.name} example</h2>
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
                  {subject && <SampleResult topic={subject} />}
                </div>
              ) : hasCourse ? (
                <TopicOverview
                  key={subject + tab}
                  topic={subject}
                  lessons={courses[subject]}
                  guides={guides}
                  guideUrl={entryUrl}
                  outline={outline}
                  guidesOnly={tab === 'Guides'}
                />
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
            </div>
          </article>
        </main>
      )}
      {!designer && !focus && (
        <footer className="doc-footer">
          <div className="doc-wrap">
            <a className="doc-brand" href={home}>
              <Layers /> AxiomAtlas
            </a>
            {groups.map(({ title, items }) => (
              <section key={title}>
                <h2>{title}</h2>
                {items.map((t) => (
                  <a key={t.name} href={topicUrl(t.name)}>
                    {t.name}
                  </a>
                ))}
              </section>
            ))}
          </div>
        </footer>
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
