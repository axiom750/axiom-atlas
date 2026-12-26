import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Maximize2, Trash2, Minimize2 } from 'lucide-react'
import {
  api,
  defaults,
  names,
  readBlocks,
  sections,
  type Entry,
  type Layout,
  type Section,
  type Values,
} from './api'
import { Button, Modal } from './components/ui'
import { Markdown, Blocks } from './Reading'
const Rich = lazy(() => import('./Rich'))
export function useGuard(dirty: boolean, save: () => void) {
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    }
    window.addEventListener('beforeunload', leave)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('beforeunload', leave)
      window.removeEventListener('keydown', key)
    }
  })
}
export default function Writer({
  entry,
  initial,
  topic: seed,
  close,
  done,
  focus,
  toggle,
}: {
  entry?: Entry
  initial: Section
  topic: string
  close: () => void
  done: (s: Section, id?: string) => void
  focus: boolean
  toggle: () => void
}) {
  const [title, T] = useState(entry?.title || ''),
    [topic, P] = useState(entry?.topic || seed),
    [tags, G] = useState(entry?.tags || ''),
    [section, S] = useState(initial)
  const [body, B] = useState(entry?.body || ''),
    [published, U] = useState(entry?.published || false)
  const [layouts, L] = useState<Layout[]>([]),
    [layoutId, I] = useState(entry?.layout_id || '')
  const [values, V] = useState<Values>(JSON.parse(entry?.content_json || '{}'))
  const [mode, M] = useState('Write'),
    [dirty, D] = useState(false),
    [error, E] = useState(''),
    [busy, A] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const blocks = readBlocks(
    entry?.layout_json || layouts.find((l) => l.id === layoutId)?.published_json,
  )
  useEffect(() => {
    if (!entry)
      api<Layout[]>('/layouts')
        .then(L)
        .catch((e) => E(e.message))
  }, [entry])
  useGuard(dirty, () => form.current?.requestSubmit())
  const change = (v: string) => {
    B(v)
    D(true)
  }
  function choose(id: string) {
    if (
      layoutId &&
      Object.values(values).some(Boolean) &&
      !confirm('Replace current layout fields?')
    )
      return
    I(id)
    V(defaults(readBlocks(layouts.find((l) => l.id === id)?.published_json)))
    M('Write')
  }
  async function save() {
    if (busy) return
    const missing = blocks.find(
      (b) => b.type !== 'divider' && b.settings?.required && !values[b.id]?.trim(),
    )
    if (missing) {
      M('Write')
      return E('Complete ' + missing.label)
    }
    if (!layoutId && !body.trim()) {
      M('Write')
      return E('Add some content before saving.')
    }
    if ((layoutId ? Object.values(values).join('') : body).length > 200000)
      return E('Keep content under 200,000 characters.')
    A(true)
    E('')
    try {
      const item = await api<Entry>(
        '/library' + (entry ? '/' + entry.id : ''),
        entry ? 'PUT' : 'POST',
        {
          section,
          title: title.trim(),
          topic: topic.trim(),
          tags,
          published: section === 'directory' && published,
          ...(layoutId ? { layoutId, content: values, body: '' } : { body }),
        },
      )
      done(section, item.id)
    } catch (e) {
      E((e as Error).message)
      A(false)
    }
  }
  return (
    <Modal
      kind={'writer ' + (focus ? 'zen' : '')}
      title={entry ? 'Edit page' : 'New page'}
      close={() => {
        if (!dirty || confirm('Discard unsaved changes?')) close()
      }}
    >
      <form
        ref={form}
        onChange={() => D(true)}
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="writer-scroll">
          <div className={'fields ' + (entry || seed ? 'filled' : '')}>
            <select
              aria-label="Section"
              value={section}
              disabled={!!entry}
              onChange={(e) => {
                if (layoutId) {
                  if (
                    Object.values(values).some(Boolean) &&
                    !confirm('Replace current layout fields?')
                  )
                    return
                  I('')
                  V({})
                }
                S(e.target.value as Section)
              }}
            >
              {sections.map((s) => (
                <option key={s} value={s}>
                  {names[s]}
                </option>
              ))}
            </select>
            {!entry && (
              <select
                aria-label="Template"
                value={layoutId}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Markdown</option>
                {layouts
                  .filter((l) => l.section === section && l.published_json)
                  .map((l) => (
                    <option value={l.id} key={l.id}>
                      {l.name}
                    </option>
                  ))}
              </select>
            )}
            <input
              placeholder="Topic"
              aria-label="Topic"
              required
              maxLength={80}
              value={topic}
              onChange={(e) => P(e.target.value)}
            />
            <input
              placeholder="Tags, comma separated"
              aria-label="Tags"
              maxLength={300}
              value={tags}
              onChange={(e) => G(e.target.value)}
            />
          </div>
          <input
            className="page-title"
            placeholder="Untitled"
            aria-label="Title"
            autoFocus
            required
            maxLength={180}
            value={title}
            onChange={(e) => T(e.target.value)}
          />
          <div className="tabs">
            {(layoutId ? ['Write', 'Preview'] : ['Write', 'Source', 'Preview']).map((m) => (
              <Button
                key={m}
                variant="ghost"
                className={mode === m ? 'active' : ''}
                onClick={() => M(m)}
              >
                {m}
              </Button>
            ))}
            <Button className="ml-auto" title="Focus mode" variant="ghost" onClick={toggle}>
              {focus ? <Minimize2 /> : <Maximize2 />}
            </Button>
          </div>
          {mode === 'Preview' ? (
            <div className="prose">
              {layoutId ? <Blocks blocks={blocks} values={values} /> : <Markdown body={body} />}
            </div>
          ) : mode === 'Source' ? (
            <textarea
              aria-label="Markdown source"
              className="source"
              value={body}
              onChange={(e) => change(e.target.value)}
            />
          ) : (
            <Suspense fallback="Opening editor…">
              {layoutId ? (
                blocks.map((b) => {
                  const v = values[b.id] || '',
                    update = (s: string) => {
                      D(true)
                      V((old) => ({ ...old, [b.id]: s }))
                    }
                  return b.type === 'divider' ? (
                    <hr key={b.id} />
                  ) : (
                    <div key={b.id} className="field">
                      {b.label}
                      {b.settings?.required ? ' *' : ''}
                      {b.type === 'heading' ? (
                        <input
                          value={v}
                          placeholder={b.settings?.placeholder}
                          onChange={(e) => update(e.target.value)}
                        />
                      ) : ['code', 'checklist'].includes(b.type) ||
                        ['split', 'metadata'].includes(b.settings?.variant || '') ? (
                        <textarea
                          rows={4}
                          placeholder={b.settings?.placeholder}
                          value={v}
                          onChange={(e) => update(e.target.value)}
                        />
                      ) : (
                        <Rich value={v} change={update} placeholder={b.settings?.placeholder} />
                      )}
                    </div>
                  )
                })
              ) : (
                <Rich value={body} change={change} />
              )}
            </Suspense>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <footer>
          {entry && (
            <Button
              variant="ghost"
              title="Delete page"
              onClick={async () => {
                if (confirm('Delete this page permanently?'))
                  try {
                    await api('/library/' + entry.id, 'DELETE')
                    done(section)
                  } catch (e) {
                    E((e as Error).message)
                  }
              }}
            >
              <Trash2 />
            </Button>
          )}
          {section === 'directory' ? (
            <label>
              <input type="checkbox" checked={published} onChange={(e) => U(e.target.checked)} />{' '}
              Public lesson
            </label>
          ) : (
            'Private'
          )}
          <span className="ml-auto">{dirty ? 'Unsaved' : ''}</span>
          <Button type="submit" disabled={busy}>
            Save page <kbd>Ctrl S</kbd>
          </Button>
        </footer>
      </form>
    </Modal>
  )
}
