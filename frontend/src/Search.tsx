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
const concepts = (r: Row, entry?: Entry) => [
  ...tags(r),
  ...Array.from((entry?.body || '').matchAll(/\[\[([^\]\n]+)\]\]/g), (m) => m[1]),
]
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
function excerpt(body: string, q: string) {
  const start = lower(body).indexOf(lower(q))
  return start < 0 ? '' : (start > 36 ? '…' : '') + body.slice(Math.max(0, start - 36), start + 90)
}
export function useIndex(rows: Row[], owner: boolean, term: string | null) {
  const [index, set] = useState<Record<string, Entry>>({})
  useEffect(() => {
    set({})
    if (!term) return
    const ctrl = new AbortController(),
      queue: Row[] = []
    async function load() {
      while (queue.length && !ctrl.signal.aborted) {
        const r = queue.shift()!
        try {
          const entry = await api<Entry>(
            endpoint(owner) + '/' + r.id,
            'GET',
            undefined,
            ctrl.signal,
          )
          if (!ctrl.signal.aborted) set((old) => ({ ...old, [r.id]: entry }))
        } catch {
          if (ctrl.signal.aborted) return
        }
      }
    }
    api<Row[]>(endpoint(owner) + '?q=' + encodeURIComponent(term), 'GET', undefined, ctrl.signal)
      .then((matches) => {
        queue.push(...matches)
        void load()
        void load()
      })
      .catch(() => {
        /* Digest shows search errors. */
      })
    return () => ctrl.abort()
  }, [rows, owner, term])
  return index
}
type Props = { rows: Row[]; owner: boolean; index: Record<string, Entry> }
function useQuery(q: string, owner: boolean) {
  const [remote, set] = useState<Row[]>([]),
    [error, E] = useState(false)
  useEffect(() => {
    const ctrl = new AbortController()
    set([])
    E(false)
    if (!q) return
    const timer = setTimeout(
      () =>
        api<Row[]>(endpoint(owner) + '?q=' + encodeURIComponent(q), 'GET', undefined, ctrl.signal)
          .then(set)
          .catch(() => {
            if (!ctrl.signal.aborted) {
              E(true)
              toast.error('Search failed. Try again.')
            }
          }),
      150,
    )
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [q, owner])
  return { remote, error }
}
export function Palette({
  rows,
  owner,
  index,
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
    { remote, error } = useQuery(q, owner)
  const matches = (name: string) => lower(name).includes(lower(q))
  const topics = unique(rows.map((r) => r.topic)).filter(matches)
  const ideas = unique(rows.flatMap((r) => concepts(r, index[r.id]))).filter(matches)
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
          index[r.id]?.body,
        ].join(' '),
      ) || remote.some((v) => v.id === r.id),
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
                            <Hit
                              text={
                                (q && excerpt(cleanText(index[r.id]?.body || ''), q)) || r.topic
                              }
                              q={q}
                            />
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
export function Digest({ term, rows, index, owner }: Props & { term: string }) {
  const { remote, error } = useQuery(term, owner)
  const related = rows.filter(
    (r) =>
      remote.some((v) => v.id === r.id) ||
      [r.topic, r.title, ...concepts(r, index[r.id])].some((x) => lower(x) === lower(term)),
  )
  return (
    <div className="digest">
      <small>Knowledge digest</small>
      <h1>{term}</h1>

      {!related.length && <p>No related pages found.</p>}
      {sections.map((s) => {
        const group = related.filter((r) => r.section === s)
        return (
          group.length > 0 && (
            <section key={s}>
              <h2>{names[s]}</h2>
              {group.map((r) => {
                const body = cleanText(index[r.id]?.body || '')
                const snippets = Array.from(body.matchAll(/\x60{3}([^\n]*)\n([\s\S]*?)\x60{3}/g))
                const detail = index[r.id]
                const commands = JSON.parse(detail?.content_json || '{}')
                return (
                  <div key={r.id}>
                    <button onClick={() => route(s, r.id)}>
                      {r.bookmarked ? <Bookmark /> : <FileText />}
                      {r.title}
                    </button>
                    <p>{body.split('\n')[0].slice(0, 180)}</p>
                    {snippets.map(([_, lang, code], i) => (
                      <Code key={i} text={code.trimEnd()} language={lang} />
                    ))}
                    {JSON.parse(detail?.layout_json || '[]')
                      .filter((b: { type: string }) => b.type === 'code')
                      .map(
                        (b: { id: string; label: string }) =>
                          commands[b.id] && (
                            <Code key={b.id} text={commands[b.id]} language={b.label} />
                          ),
                      )}
                  </div>
                )
              })}
            </section>
          )
        )
      })}
    </div>
  )
}
