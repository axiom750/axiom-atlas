import { useState, useRef, useLayoutEffect } from 'react'
import { toast } from 'sonner'
import { Trash2, Check, LoaderCircle, RotateCcw, Settings2 } from 'lucide-react'
import { api, diaryBody, diaryTag, today, type Entry, type Sticky } from './api'
import { Button, useDecision } from './components/ui'
import { Stamp, Stickies, position, StickyPad } from './Diary'
import { useGuard, type LeaveRef } from './Writer'
import Rich from './Rich'
import { wrapDiaryText } from './DiaryTextFlow'

const idleDelay = 5_000
const minimumSaveInterval = 20_000
const longestWait = 60_000

export default function Notebook({
  entry,
  nextPage,
  leave,
  saved,
  deleted,
}: {
  entry?: Entry
  nextPage: number
  leave: LeaveRef
  saved: (entry: Entry) => void
  deleted: () => void
}) {
  const [stamp] = useState(() => entry?.diary ?? { date: today(), page: nextPage })
  const [draft, setDraft] = useState(() => ({
    title: entry?.title || '',
    body: entry?.body || '',
    topic: entry?.topic || '',
    tags: entry?.tags || '',
    notes: entry?.stickies || ([] as Sticky[]),
  }))
  const paper = useRef<HTMLDivElement>(null)
  const [mode, modeTo] = useState<'write' | 'source'>('write')
  const [status, setStatus] = useState(entry ? 'Saved' : 'New page')
  const { dialog, ask } = useDecision()
  const latest = useRef(draft)
  // TipTap owns the live document. Read it synchronously before saving or leaving Write mode.
  const pendingBody = useRef<(() => string) | null>(null)
  function captureBody() {
    if (!pendingBody.current) return
    latest.current = { ...latest.current, body: pendingBody.current() }
    pendingBody.current = null
  }
  const stored = useRef(draft)
  const id = useRef(entry?.id)
  const revision = useRef(entry?.revision)
  const timer = useRef<number | undefined>(undefined)
  const saving = useRef<Promise<boolean> | null>(null)
  const firstEdit = useRef<number | null>(null)
  const lastEdit = useRef(0)
  const lastWrite = useRef(0)
  const pendingDelete = useRef(false)
  const failed = useRef(false)
  const [deleting, setDeleting] = useState(false)
  const onSaved = useRef(saved)
  onSaved.current = saved

  // One writer per open page. A POST must finish before subsequent edits can PUT its ID.
  async function saveSnapshot() {
    if (latest.current === stored.current || pendingDelete.current) return true
    failed.current = false
    try {
      captureBody()
      const snapshot = latest.current
      const notes = snapshot.notes
      const body = diaryBody(snapshot.body, notes)
      if (!id.current && !body.trim() && !snapshot.title.trim()) {
        stored.current = snapshot
        firstEdit.current = null
        setStatus('New page')
        return true
      }
      const tags = [diaryTag(stamp.date, stamp.page), snapshot.tags].filter(Boolean).join(',')
      if (tags.length > 300 || body.length > 200000)
        throw Error('Shorten tags or page content to save this note.')
      lastWrite.current = Date.now()
      firstEdit.current = null
      setStatus('Saving')
      const page = await api<Entry>(
        '/library' + (id.current ? '/' + id.current : ''),
        id.current ? 'PUT' : 'POST',
        {
          revision: revision.current,
          section: 'digest',
          published: false,
          title: snapshot.title.trim() || 'Notes for ' + stamp.date,
          topic: snapshot.topic.trim() || 'Journal',
          tags,
          body: body.trim() ? body : '<!--atlas-empty-->',
        },
      )
      id.current = page.id
      revision.current = page.revision
      stored.current = snapshot
      onSaved.current(page)
      if (latest.current === snapshot) {
        firstEdit.current = null
        setStatus('Saved')
      } else {
        setStatus('Unsaved')
      }
      return true
    } catch (error) {
      failed.current = true
      setStatus('Retry save')
      toast.error((error as Error).message)
      return false
    }
  }
  function scheduleSave() {
    clearTimeout(timer.current)
    if (failed.current || saving.current || pendingDelete.current || firstEdit.current === null)
      return
    const due = Math.max(
      lastWrite.current + minimumSaveInterval,
      Math.min(lastEdit.current + idleDelay, firstEdit.current + longestWait),
    )
    timer.current = window.setTimeout(() => void saveOnce(), Math.max(0, due - Date.now()))
  }
  function saveOnce() {
    if (!saving.current) {
      saving.current = saveSnapshot().then((ok) => {
        saving.current = null
        if (ok) scheduleSave()
        return ok
      })
    }
    return saving.current
  }
  async function flush() {
    clearTimeout(timer.current)
    while (latest.current !== stored.current && !pendingDelete.current) {
      if (!(await saveOnce())) return false
      clearTimeout(timer.current)
    }
    return true
  }
  function change(patch: Partial<typeof draft>, read?: () => string) {
    if (pendingDelete.current) return
    latest.current = { ...latest.current, ...patch }
    if (read) pendingBody.current = read
    else setDraft(latest.current)
    if (!failed.current) setStatus('Unsaved')
    lastEdit.current = Date.now()
    firstEdit.current ??= lastEdit.current
    scheduleSave()
  }
  useGuard(() => {
    if (!dialog) void flush()
  })
  const stickyGeometry = JSON.stringify(
    draft.notes.map(({ id, x, y, width, height }) => [id, x, y, width, height]),
  )
  const hasNotes = draft.notes.length > 0
  useLayoutEffect(() => {
    const page = paper.current!
    if (mode !== 'write' || !hasNotes) {
      page.style.removeProperty('--diary-wrap-height')
      return
    }
    wrapDiaryText(page)
    // Resizing the paper changes line wrapping. Typing only changes its height.
    let width = 0
    let frame = 0
    const observer = new ResizeObserver(([size]) => {
      if (width === size.contentRect.width) return
      width = size.contentRect.width
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => wrapDiaryText(page))
    })
    observer.observe(page)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [stickyGeometry, hasNotes, mode])
  useLayoutEffect(() => {
    leave.current = async (run) => {
      if (failed.current) {
        toast.error('Retry the save before leaving this note.')
        return
      }
      if (!pendingDelete.current && (await flush())) run()
    }
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current === stored.current || pendingDelete.current) return
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      leave.current = null
      clearTimeout(timer.current)
      window.removeEventListener('beforeunload', warn)
    }
  }, [])
  function remove() {
    ask({
      title: 'Delete diary page?',
      detail: 'This permanently removes the page and its sticky notes.',
      action: 'Delete page',
      run: async () => {
        pendingDelete.current = true
        setDeleting(true)
        clearTimeout(timer.current)
        try {
          await saving.current
          if (id.current) await api('/library/' + id.current, 'DELETE')
          deleted()
        } catch (e) {
          pendingDelete.current = false
          setDeleting(false)
          setStatus('Retry save')
          throw e
        }
      },
    })
  }
  return (
    <article className="diary notebook">
      {dialog}
      <Stamp {...stamp} />
      <div className="note-tools">
        <button
          className="sync"
          onClick={() => void flush()}
          disabled={status !== 'Retry save' && status !== 'Unsaved'}
          title={status === 'Unsaved' ? 'Save now (Ctrl+S or Cmd+S)' : undefined}
          aria-live="polite"
        >
          {status === 'Saved' ? (
            <Check />
          ) : status === 'Saving' ? (
            <LoaderCircle className="animate-spin" />
          ) : status === 'Retry save' ? (
            <RotateCcw />
          ) : null}
          {status}
        </button>
        <StickyPad paper={paper} add={(note) => change({ notes: [...draft.notes, note] })} />
        <Button
          variant="ghost"
          onClick={() => {
            captureBody()
            setDraft(latest.current)
            modeTo(mode === 'write' ? 'source' : 'write')
          }}
        >
          {mode === 'write' ? 'Source' : 'Write'}
        </Button>
        {id.current && (
          <Button title="Delete page" variant="ghost" onClick={remove}>
            <Trash2 />
          </Button>
        )}
      </div>
      <div inert={deleting}>
        <input
          aria-label="Title"
          placeholder="Untitled"
          className="page-title"
          value={draft.title}
          maxLength={180}
          onChange={(e) => change({ title: e.target.value })}
        />
        <details className="note-properties">
          <summary>
            <Settings2 />
            {draft.topic || 'Journal'}
            {draft.tags ? ' / ' + draft.tags : ''}
          </summary>
          <div className="fields">
            <input
              aria-label="Topic"
              maxLength={80}
              value={draft.topic}
              placeholder="Journal"
              onChange={(e) => change({ topic: e.target.value })}
            />
            <input
              aria-label="Tags"
              value={draft.tags}
              maxLength={265}
              placeholder="Tags"
              onChange={(e) => change({ tags: e.target.value })}
            />
          </div>
        </details>
        <div
          ref={paper}
          className="paper-body"
          style={{
            minHeight:
              'max(var(--photo-bottom, 0px), ' +
              Math.max(
                640,
                ...draft.notes.map((n, i) => position(n, i).y + position(n, i).height + 50),
              ) +
              'px)',
          }}
        >
          {mode === 'write' && (
            <Stickies notes={draft.notes} change={(notes) => change({ notes })} />
          )}
          {mode === 'source' ? (
            <textarea
              className="source"
              aria-label="Markdown source"
              value={draft.body}
              onChange={(e) => change({ body: e.target.value })}
            />
          ) : (
            <Rich
              diary
              value={draft.body}
              defer={(read) => change({}, read)}
              placeholder="Write here, or type / for commands…"
            />
          )}
        </div>
      </div>
    </article>
  )
}
