import { topics, placements, placementFor, pageTags } from './topics'
import { PicturePicker, pictureMarkdown } from './Images'
import { toast } from 'sonner'
import { Choice, useDecision } from './components/ui'
import { Loader } from './components/Loader'
import { Tabs } from 'radix-ui'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Trash2, X } from 'lucide-react'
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
import { Button } from './components/ui'
import { Markdown, Blocks } from './Reading'
const Rich = lazy(() => import('./Rich'))
export function useGuard(save: () => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
    }
  })
}
export type LeaveRef = React.RefObject<null | ((run: () => void) => void)>
export default function Writer({
  entry,
  initial,
  topic: seed,
  close,
  done,
  leave,
}: {
  entry?: Entry
  initial: Section
  topic: string
  close: () => void
  done: (s: Section, page?: Entry) => void
  leave: LeaveRef
}) {
  const [title, T] = useState(entry?.title || ''),
    [topic, P] = useState(entry?.topic || seed),
    [placement, place] = useState(
      entry?.section === 'directory' ? placementFor(entry.tags) : 'guide',
    ),
    [tags, G] = useState(entry?.section === 'directory' ? pageTags(entry.tags) : entry?.tags || ''),
    [section, S] = useState(initial)
  const [body, B] = useState(entry?.body || ''),
    [published, U] = useState(entry?.published || false)
  const [layouts, L] = useState<Layout[]>([]),
    [layoutId, I] = useState(entry?.layout_id || '')
  const [values, V] = useState<Values>(JSON.parse(entry?.content_json || '{}'))
  const pendingBody = useRef<(() => string) | null>(null)
  function captureBody() {
    if (!pendingBody.current) return body
    const value = pendingBody.current()
    pendingBody.current = null
    B(value)
    return value
  }
  const [mode, M] = useState('Write'),
    [dirty, D] = useState(false),
    [busy, A] = useState(false)

  const form = useRef<HTMLFormElement>(null)
  const blocks = readBlocks(
    entry?.layout_json || layouts.find((l) => l.id === layoutId)?.published_json,
  )
  useEffect(() => {
    if (!entry)
      api<Layout[]>('/layouts')
        .then(L)
        .catch((e) => toast.error(e.message))
  }, [entry])
  const { ask, dialog } = useDecision()
  useGuard(() => {
    if (!dialog) form.current?.requestSubmit()
  })
  const change = (v: string) => {
    B(v)
    D(true)
  }
  function choose(id: string, next = section) {
    const run = () => {
      captureBody()
      I(id)
      if (next !== section) U(false)
      S(next)
      D(true)
      V(defaults(readBlocks(layouts.find((l) => l.id === id)?.published_json)))
      M('Write')
    }
    if (layoutId && Object.values(values).some(Boolean))
      ask({
        title: 'Replace layout fields?',
        detail: 'Content entered in the current layout will be cleared.',
        action: 'Replace fields',
        run,
      })
    else run()
  }
  async function save() {
    if (busy) return
    const body = captureBody()
    const savedTags =
      section === 'directory'
        ? [placement === 'guide' ? '' : placement, pageTags(tags)].filter(Boolean).join(',')
        : tags
    if (savedTags.length > 300) {
      toast.error('Shorten the tags to fit the page settings.')
      return
    }
    if (!title.trim() || !topic.trim()) {
      toast.error('Enter a title and topic.')
      return
    }
    const missing = blocks.find(
      (b) => b.type !== 'divider' && b.settings?.required && !values[b.id]?.trim(),
    )
    if (missing) {
      M('Write')
      return toast.error('Complete ' + missing.label)
    }
    if (!layoutId && !body.trim()) {
      M('Write')
      return toast.error('Add some content before saving.')
    }
    if ((layoutId ? Object.values(values).join('') : body).length > 200000)
      return toast.error('Keep content under 200,000 characters.')
    A(true)

    try {
      const item = await api<Entry>(
        '/library' + (entry ? '/' + entry.id : ''),
        entry ? 'PUT' : 'POST',
        {
          section,
          title: title.trim(),
          revision: entry?.revision,
          topic: topic.trim(),
          tags: savedTags,
          published: section === 'directory' && published,
          ...(layoutId ? { layoutId, content: values, body: '' } : { body }),
        },
      )
      done(section, item)
    } catch (e) {
      toast.error((e as Error).message)
      A(false)
    }
  }
  function discard(run: () => void) {
    if (busy) return
    if (!dirty) return run()
    ask({
      title: 'Discard changes?',
      detail: 'Your unsaved writing will be lost.',
      action: 'Discard changes',
      run,
    })
  }
  useEffect(() => {
    leave.current = discard
    return () => {
      leave.current = null
    }
  })
  return (
    <article className="writer inline-writer">
      <div className="editor-bar">
        <strong>{entry ? 'Edit page' : 'New page'}</strong>
        <Button title="Close" variant="ghost" onClick={() => discard(close)}>
          <X />
        </Button>
      </div>
      {dialog}
      <form
        noValidate
        ref={form}
        onChange={() => D(true)}
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="writer-scroll">
          <div className={'fields ' + (entry || seed ? 'filled' : '')}>
            <Choice
              label="Section"
              value={section}
              disabled={!!entry}
              options={sections.filter((x) => x !== 'notes').map((x) => [x, names[x]])}
              onChange={(x) => choose('', x as Section)}
            />
            {!entry && (
              <Choice
                label="Template"
                value={layoutId}
                options={[
                  ['', 'Markdown'],
                  ...layouts
                    .filter((l) => l.section === section && l.published_json)
                    .map((l) => [l.id, l.name] as [string, string]),
                ]}
                onChange={(id) => choose(id)}
              />
            )}
            <input
              list={section === 'directory' ? 'doc-topics' : undefined}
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
            {section === 'directory' && (
              <>
                <datalist id="doc-topics">
                  {topics.map((t) => (
                    <option key={t.name} value={t.name} />
                  ))}
                </datalist>
                <Choice
                  label="Documentation placement"
                  value={placement}
                  options={placements}
                  onChange={(v) => {
                    place(v)
                    D(true)
                  }}
                />
              </>
            )}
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
            <Tabs.Root
              value={mode}
              onValueChange={(mode) => {
                captureBody()
                M(mode)
              }}
            >
              <Tabs.List aria-label="Editing mode" className="tabs">
                {(layoutId ? ['Write', 'Preview'] : ['Write', 'Source', 'Preview']).map((m) => (
                  <Tabs.Trigger
                    key={m}
                    value={m}
                    className={'ghost rounded-lg ' + (mode === m ? 'active' : '')}
                  >
                    {m}
                  </Tabs.Trigger>
                ))}
              </Tabs.List>
            </Tabs.Root>
            {mode === 'Source' && (
              <PicturePicker onPick={(pic) => change(body + '\n\n' + pictureMarkdown(pic))} />
            )}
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
            <Suspense fallback={<Loader />}>
              {layoutId ? (
                <div className="blocks">
                  {blocks.map((b) => {
                    const v = values[b.id] || '',
                      update = (s: string) => {
                        D(true)
                        V((old) => ({ ...old, [b.id]: s }))
                      }
                    return b.type === 'divider' ? (
                      <hr key={b.id} />
                    ) : (
                      <div key={b.id} className={'field ' + (b.settings?.span || 'full')}>
                        {b.label}
                        {b.settings?.required ? ' *' : ''}
                        {b.id.startsWith('image-') ? (
                          <>
                            <Markdown body={v} />
                            <PicturePicker
                              replace={!!v}
                              onPick={(pic) => update(pictureMarkdown(pic))}
                            />
                          </>
                        ) : b.type === 'heading' ? (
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
                  })}
                </div>
              ) : (
                <Rich
                  value={body}
                  defer={(read) => {
                    pendingBody.current = read
                    D(true)
                  }}
                />
              )}
            </Suspense>
          )}
        </div>

        <footer>
          {entry && (
            <Button
              variant="ghost"
              title="Delete page"
              onClick={() =>
                ask({
                  title: 'Delete page?',
                  detail: 'Permanently delete “' + title + '”? This cannot be undone.',
                  action: 'Delete page',
                  run: async () => {
                    await api('/library/' + entry.id, 'DELETE')
                    done(section)
                  },
                })
              }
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
    </article>
  )
}
