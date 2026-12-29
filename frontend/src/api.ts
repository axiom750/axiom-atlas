export const names = {
  directory: 'Directory',
  digest: 'Digest',
  cheatsheets: 'Cheatsheets',
  notes: 'Notes',
}
export type Section = keyof typeof names
export const sections = Object.keys(names) as Section[]
export type Block = {
  id: string
  type: string
  label: string
  settings?: import('./SectionStyle').SectionStyle & {
    variant?: string
    span?: 'full' | 'half'
    placeholder?: string
    initial?: string
    required?: boolean
    language?: string
  }
}
export type Layout = {
  id: string
  name: string
  section: Section
  draft_json: string
  published_json?: string
}
export type Row = {
  id: string
  title: string
  topic: string
  section: Section
  tags: string
  published: boolean
  bookmarked?: boolean
  diary?: { date: string; page: number }
  revision?: number
  has_draft?: boolean
  updated_at: string
}
export type Entry = Row & {
  design_json?: string
  design_draft?: string
  stickies?: Sticky[]
  body: string
  layout_id?: string
  layout_json?: string
  content_json?: string
  rendered_html?: string
}
export type Sticky = {
  width?: number
  height?: number
  x?: number
  y?: number
  id: string
  text: string
  color: 'lemon' | 'mint' | 'rose' | 'sky'
}
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)
export const dateLabel = (date: string) =>
  new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
export const cleanText = (body: string) =>
  body.replace(/data:image\/(?:webp|png|jpeg);base64,[a-z0-9+/=]+/gi, '')
export const diaryTag = (date: string, page: number) => 'atlas:diary:' + date + ':' + page
export const diaryBody = (body: string, stickies: Sticky[]) =>
  body +
  (stickies.length
    ? '\n\n<!--atlas-stickies:' +
      JSON.stringify(stickies).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e') +
      '-->'
    : '')
// Reserved metadata on private Digest records keeps existing APIs and database intact.
function decode(entry: Entry) {
  const match =
    entry.section === 'digest' &&
    !entry.layout_id &&
    entry.tags?.match(/^atlas:diary:(\d{4}-\d\d-\d\d):(\d+)(?:,|$)/)
  if (!match) return entry
  entry.diary = { date: match[1], page: Number(match[2]) }
  entry.section = 'notes'
  if (entry.body === '<!--atlas-empty-->') entry.body = ''
  entry.tags = entry.tags.slice(match[0].length)
  const trailer = entry.body?.match(/\n\n<!--atlas-stickies:(\[.*\])-->$/)
  if (trailer) {
    try {
      const notes = JSON.parse(trailer[1])
      if (
        Array.isArray(notes) &&
        notes.every(
          (n) =>
            n &&
            typeof n.text === 'string' &&
            typeof n.id === 'string' &&
            ['lemon', 'mint', 'rose', 'sky'].includes(n.color),
        )
      ) {
        entry.stickies = notes
        entry.body = entry.body.slice(0, trailer.index)
      }
    } catch {
      /* Preserve malformed metadata as source text. */
    }
  }
  return entry
}
export type Values = Record<string, string>
export const tags = (r: Row) =>
  r.tags
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
export const endpoint = (owner: boolean) => (owner ? '/library' : '/learn')
// Share only concurrent reads within this tab. Drop every result on settlement.
const reads = new Map<
  string,
  { controller: AbortController; promise: Promise<unknown>; users: number }
>()
function notifyTabs(key: string) {
  try {
    localStorage.setItem(key, String(Date.now()))
  } catch {
    /* Storage may be disabled. */
  }
}
export async function api<T = void>(
  path: string,
  method = 'GET',
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  if (document.documentElement.hasAttribute('data-session-locked') && path !== '/auth/me')
    throw Error('Sign in again to continue.')
  if (method !== 'GET' || path.startsWith('/auth/')) return request<T>(path, method, data, signal)
  signal?.throwIfAborted()
  let read = reads.get(path)
  if (!read) {
    const controller = new AbortController()
    const promise = request<T>(path, method, data, controller.signal).finally(() => {
      if (reads.get(path)?.controller === controller) reads.delete(path)
    })
    read = { controller, promise, users: 0 }
    reads.set(path, read)
  }
  read.users++
  const active = read
  return new Promise<T>((resolve, reject) => {
    function cancel() {
      if (--active.users === 0) {
        if (reads.get(path) === active) reads.delete(path)
        active.controller.abort()
      }
      reject(signal?.reason)
    }
    signal?.addEventListener('abort', cancel, { once: true })
    active.promise
      .then((value) => resolve(value as T), reject)
      .finally(() => signal?.removeEventListener('abort', cancel))
  })
}
async function request<T>(
  path: string,
  method = 'GET',
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const headers = new Headers()
  if (method !== 'GET') {
    const csrf = await api<{ headerName: string; token: string }>('/auth/csrf')
    headers.set(csrf.headerName, csrf.token)
  }
  if (method !== 'GET' && document.documentElement.hasAttribute('data-session-locked'))
    throw Error('Sign in again to continue.')
  const form = data instanceof URLSearchParams
  if (data !== undefined && !form) headers.set('Content-Type', 'application/json')
  const res = await fetch('/api' + path, {
    method,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
    signal:
      method === 'GET'
        ? AbortSignal.any([AbortSignal.timeout(60000), ...(signal ? [signal] : [])])
        : signal,
    body: form ? data : JSON.stringify(data),
  })
  if (res.status === 401 && path !== '/auth/login') {
    if (!path.startsWith('/learn') && location.pathname.startsWith('/admin'))
      window.dispatchEvent(new Event('atlas-expired'))
    throw Error('Session expired. Sign in again in another tab, then retry this action.')
  }
  if (res.status === 409)
    throw Error('Another editor saved a newer revision. Copy your changes before reloading.')
  if (!res.ok)
    throw Error(
      res.status === 401
        ? 'Check your sign-in details.'
        : res.status === 404
          ? 'Page unavailable.'
          : res.status === 400
            ? 'Check the fields and content limits.'
            : 'Request failed (' + res.status + '). Please retry.',
    )
  if (method !== 'GET') {
    reads.clear()
    if (path === '/auth/logout') notifyTabs('atlas.logout')
    if (path.startsWith('/library') && !path.includes('/bookmark')) {
      const page = data as { section?: Section; stageOnly?: boolean } | undefined
      if (method === 'DELETE' || (page?.section === 'directory' && !page.stageOnly))
        notifyTabs('atlas.public.updated')
    }
  }
  if (res.status === 204) return undefined as T
  const payload = await res.json()
  if (path.startsWith('/library'))
    return (Array.isArray(payload) ? payload.map(decode) : decode(payload)) as T
  return payload
}
export function route(section: Section, id?: string, digest?: string, bookmarks?: boolean) {
  if (digest && !location.pathname.startsWith('/admin')) {
    dispatchEvent(new CustomEvent('docs-search', { detail: digest }))
    return
  }
  const q = new URLSearchParams({ section })
  if (id) q.set('entry', id)
  if (digest) q.set('digest', digest)
  dispatchEvent(new CustomEvent('atlas-route', { detail: { query: q, bookmarks } }))
}
export const readBlocks = (json?: string): Block[] => JSON.parse(json || '[]')
export const defaults = (blocks: Block[]): Values =>
  Object.fromEntries(
    blocks.filter((b) => b.type !== 'divider').map((b) => [b.id, b.settings?.initial || '']),
  )
