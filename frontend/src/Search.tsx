import type { Layout } from './api'
import { toast } from 'sonner'
import { Lock, Globe2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Command } from 'cmdk'
import { Search, Hash, Layers, FileText, Bookmark } from 'lucide-react'
import { cleanText, api, endpoint, route, sections, tags, names, type Entry, type Row } from './api'
import { Modal } from './components/ui'
import { Code } from './Reading'

const lower = (s: string) => s.toLocaleLowerCase()
const concepts = (row: Row) => tags(row)
const unique = (xs: string[]) => Array.from(new Set(xs)).sort()
function Hit({ text, q }: { text: string; q: string }) {
  const start = lower(text).indexOf(lower(q))
  if (!q || start < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, start + q.length)}</mark>
      {text.slice(start + q.length)}
    </>
  )
}
type Props = { rows: Row[]; owner: boolean }
function useQuery(q: string, owner: boolean, rows: Row[]) {
  const [loading, load] = useState(false)
  const [remote, set] = useState<Row[]>([]),
    [error, E] = useState(false)
  useEffect(() => {
    const ctrl = new AbortController()
    set([])
    E(false)
    load(!!q)
    if (!q) return
    const timer = setTimeout(
      () =>
        api<Row[]>(endpoint(owner) + '?q=' + encodeURIComponent(q), 'GET', undefined, ctrl.signal)
          .then((matches) => {
            if (!ctrl.signal.aborted) set(matches)
          })
          .catch(() => {
            if (!ctrl.signal.aborted) {
              E(true)
              toast.error('Search failed. Try again.')
            }
          })
          .finally(() => {
            if (!ctrl.signal.aborted) load(false)
          }),
      150,
    )
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [q, owner, rows])
  return { remote, error, loading }
}
export function Palette({
  rows,
  owner,
  close,
  chooseTemplate,
}: { close: () => void; chooseTemplate: (layout: Layout) => void } & Props) {
  const [layouts, templates] = useState<Layout[]>([])
  useEffect(() => {
    if (!owner) return
    const ctrl = new AbortController()
    api<Layout[]>('/layouts', 'GET', undefined, ctrl.signal)
      .then(templates)
      .catch(() => {
        if (!ctrl.signal.aborted) toast.error('Templates unavailable')
      })
    return () => ctrl.abort()
  }, [owner])
  const [query, set] = useState('')
  const q = query.trim(),
    { remote, error } = useQuery(q, owner, rows)
  const remoteIds = new Set(remote.map((r) => r.id))
  const matches = (name: string) => lower(name).includes(lower(q))
  const topics = unique(rows.map((r) => r.topic)).filter(matches)
  const ideas = unique(rows.flatMap((r) => concepts(r))).filter(matches)
  if (q && remote.length && !ideas.includes(q) && !topics.includes(q)) ideas.unshift(q)
  const hits = rows.filter(
    (r) =>
      matches(
        [
          r.topic,
          r.title,
          r.tags,
          r.diary?.date,
          r.bookmarked ? 'bookmarked' : '',
          r.has_draft || (!r.published && r.section === 'directory') ? 'draft' : '',
        ].join(' '),
      ) || remoteIds.has(r.id),
  )
  return (
    <Modal title="Search knowledge" close={close} kind="palette">
      <Command shouldFilter={false} loop>
        <div className="query">
          <Search />
          <Command.Input
            autoFocus
            placeholder="Search topics, concepts and pages…"
            maxLength={250}
            value={query}
            onValueChange={set}
          />
          <kbd>Esc</kbd>
        </div>
        <Command.List>
          <Command.Empty>
            {error ? 'Search unavailable. Try again.' : 'No matching pages'}
          </Command.Empty>
          {[topics, ideas].map(
            (list, i) =>
              list.length > 0 && (
                <Command.Group key={i} heading={i ? 'Concepts' : 'Topics'}>
                  {list.map((x) => (
                    <Command.Item
                      value={i + ':' + x}
                      key={x}
                      onSelect={() => {
                        close()
                        route('directory', undefined, x)
                      }}
                    >
                      {i ? <Hash /> : <Layers />}
                      <span>
                        <Hit text={x} q={q} />
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ),
          )}
          {sections.map(
            (s, i) =>
              hits.some((r) => r.section === s) && (
                <Command.Group
                  key={s}
                  heading={['Directory lessons', 'Digest notes', 'Cheatsheets', 'Notes'][i]}
                >
                  {hits
                    .filter((r) => r.section === s)
                    .map((r) => (
                      <Command.Item
                        key={r.id}
                        value={r.id}
                        onSelect={() => {
                          close()
                          route(s, r.id)
                        }}
                      >
                        <FileText className="badge-icon" />
                        <span>
                          <Hit text={r.title} q={q} />
                          <small>
                            <Hit text={r.topic} q={q} />
                          </small>
                        </span>
                        <div className="visibility">
                          {r.published ? (
                            <>
                              <Globe2 />
                              Public
                            </>
                          ) : (
                            <>
                              <Lock />
                              Private
                            </>
                          )}
                        </div>
                      </Command.Item>
                    ))}
                </Command.Group>
              ),
          )}
          {owner && (
            <Command.Group heading="Templates">
              {layouts
                .filter((l) => matches(l.name))
                .map((l) => (
                  <Command.Item
                    key={l.id}
                    value={'template' + l.id}
                    onSelect={() => {
                      close()
                      chooseTemplate(l)
                    }}
                  >
                    <Layers />
                    {l.name}
                    <small>{names[l.section]}</small>
                  </Command.Item>
                ))}
            </Command.Group>
          )}
        </Command.List>
      </Command>
    </Modal>
  )
}
export function Digest({ term, rows }: { rows: Row[]; term: string }) {
  const { remote, error, loading } = useQuery(term, true, rows)
  const remoteIds = new Set(remote.map((r) => r.id))
  const related = rows.filter(
    (r) =>
      remoteIds.has(r.id) ||
      [r.topic, r.title, ...concepts(r)].some((x) => lower(x) === lower(term)),
  )
  const [limit, setLimit] = useState(3)
  const shown = new Set(related.slice(0, limit).map((r) => r.id))
  return (
    <div className="digest">
      <small>Knowledge digest</small>
      <h1>{term}</h1>

      {error ? (
        <p role="alert">Search unavailable. Showing local matches.</p>
      ) : (
        !related.length && <p role="status">{loading ? 'Searching…' : 'No related pages found.'}</p>
      )}
      {sections.map((s) => {
        const group = related.filter((r) => r.section === s)
        return (
          group.length > 0 && (
            <section key={s}>
              <h2>{names[s]}</h2>
              {group.map((r) => {
                return (
                  <div key={r.id}>
                    <button onClick={() => route(s, r.id)}>
                      {r.bookmarked ? <Bookmark /> : <FileText />}
                      {r.title}
                    </button>
                    <Details key={r.updated_at} row={r} visible={shown.has(r.id)} />
                  </div>
                )
              })}
            </section>
          )
        )
      })}
      {limit < related.length && (
        <button onClick={() => setLimit((n) => n + 5)}>Show more previews</button>
      )}
    </div>
  )
}

// Keep full bodies (including embedded images) out of the search result list until requested.
function Details({ row, visible }: { row: Row; visible: boolean }) {
  const [detail, set] = useState<Entry>()
  const [requested, request] = useState(0)
  const [error, fail] = useState(false)
  const active = visible || requested > 0
  useEffect(() => {
    if (!active) return
    const ctrl = new AbortController()
    fail(false)
    api<Entry>('/library/' + encodeURIComponent(row.id), 'GET', undefined, ctrl.signal)
      .then((entry) => {
        if (!ctrl.signal.aborted) set(entry)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true)
      })
    return () => ctrl.abort()
  }, [row.id, active, requested])
  if (!active || error)
    return (
      <button onClick={() => request((n) => n + 1)}>
        {error ? 'Retry preview' : 'Show preview'}
      </button>
    )
  if (!detail) return null
  const body = cleanText(detail.body || '')
  const snippets = Array.from(body.matchAll(/\x60{3}([^\n]*)\n([\s\S]*?)\x60{3}/g))
  const commands = JSON.parse(detail.content_json || '{}')
  return (
    <>
      <p>{body.split('\n')[0].slice(0, 180)}</p>
      {snippets.map(([_, lang, code], i) => (
        <Code key={i} text={code.trimEnd()} language={lang} />
      ))}
      {JSON.parse(detail.layout_json || '[]')
        .filter((b: { type: string }) => b.type === 'code')
        .map(
          (b: { id: string; label: string }) =>
            commands[b.id] && <Code key={b.id} text={commands[b.id]} language={b.label} />,
        )}
    </>
  )
}
