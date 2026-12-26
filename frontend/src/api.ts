export const names = { directory: 'Directory', digest: 'Digest', cheatsheets: 'Cheatsheets' }
export type Section = keyof typeof names
export const sections = Object.keys(names) as Section[]
export type Block = {
  id: string
  type: string
  label: string
  settings?: {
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
  updated_at: string
}
export type Entry = Row & {
  body: string
  layout_id?: string
  layout_json?: string
  content_json?: string
  rendered_html?: string
}
export type Values = Record<string, string>
export const tags = (r: Row) =>
  r.tags
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
export const endpoint = (owner: boolean) => (owner ? '/library' : '/learn')
export async function api<T = void>(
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
  const form = data instanceof URLSearchParams
  if (data !== undefined && !form) headers.set('Content-Type', 'application/json')
  const res = await fetch('/api' + path, {
    method,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
    body: form ? data : JSON.stringify(data),
  })
  if (res.status === 401 && path !== '/auth/login') {
    location.replace('/')
    throw Error('Session expired')
  }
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
  return res.status === 204 ? (undefined as T) : res.json()
}
export function route(section: Section, id?: string, digest?: string) {
  const q = new URLSearchParams({ section })
  if (id) q.set('entry', id)
  if (digest) q.set('digest', digest)
  history.pushState(null, '', '/?' + q)
  dispatchEvent(new Event('atlas-route'))
  window.scrollTo(0, 0)
}
export const readBlocks = (json?: string): Block[] => JSON.parse(json || '[]')
export const defaults = (blocks: Block[]): Values =>
  Object.fromEntries(
    blocks.filter((b) => b.type !== 'divider').map((b) => [b.id, b.settings?.initial || '']),
  )
