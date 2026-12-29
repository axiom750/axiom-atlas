import { type SectionStyle, sectionStyle } from './SectionStyle'
import { type ReactNode } from 'react'
import { type Entry, type Sticky, readBlocks } from './api'
import { Blocks, Markdown, Code } from './Reading'
import { safeImage } from './Images'
import './canvas.css'

import {
  Pin,
  PlayCircle,
  Link2,
  ArrowUpRight,
  GripVertical,
  ArrowLeft,
  Plus,
  Pencil,
  FileText,
  PenLine,
  ExternalLink,
  Eye,
  Upload,
  Check,
  ArrowUp,
  ArrowDown,
  StretchHorizontal,
  Columns2,
  Copy,
  Trash2,
  CirclePlus,
  Undo2,
  AlignLeft,
  Heading,
  Image,
  Code as CodeIcon,
  Video,
  Minus,
  NotebookPen,
  FilePlus,
  BookOpen,
  History,
  Bookmark,
  FilePen,
  LayoutDashboard,
  PanelsTopLeft,
  BringToFront,
} from 'lucide-react'

const icons = {
  push_pin: Pin,
  play_circle: PlayCircle,
  link: Link2,
  north_east: ArrowUpRight,
  drag_indicator: GripVertical,
  arrow_back: ArrowLeft,
  add: Plus,
  edit: Pencil,
  article: FileText,
  draw: PenLine,
  open_in_new: ExternalLink,
  visibility: Eye,
  publish: Upload,
  check: Check,
  arrow_upward: ArrowUp,
  arrow_downward: ArrowDown,
  width_full: StretchHorizontal,
  view_column: Columns2,
  content_copy: Copy,
  delete: Trash2,
  add_circle: CirclePlus,
  undo: Undo2,
  notes: AlignLeft,
  title: Heading,
  image: Image,
  code: CodeIcon,
  smart_display: Video,
  horizontal_rule: Minus,
  edit_note: NotebookPen,
  post_add: FilePlus,
  auto_stories: BookOpen,
  history: History,
  bookmark: Bookmark,
  draft: FilePen,
  space_dashboard: LayoutDashboard,
  dashboard_customize: PanelsTopLeft,
  flip_to_front: BringToFront,
}
export type IconName = keyof typeof icons
export function Icon({ name }: { name: IconName }) {
  const Glyph = icons[name]
  return <Glyph aria-hidden="true" className="atlas-icon" size="1em" />
}
export type Part = SectionStyle & {
  span?: number
  imageWidth?: number
  description?: string
  id: string
  kind:
    | 'body'
    | 'layout'
    | 'text'
    | 'heading'
    | 'image'
    | 'video'
    | 'link'
    | 'code'
    | 'sticky'
    | 'callout'
    | 'accordion'
    | 'table'
    | 'checklist'
    | 'quote'
    | 'divider'
  value: string
  label?: string
  half?: boolean
  color?: Sticky['color']
  refId?: string
}
export type Design = { parts: Part[]; notes: Sticky[] }
export function designOf(entry: Entry): Design {
  if (entry.design_json)
    try {
      const { parts, notes } = JSON.parse(entry.design_json)
      if (
        Array.isArray(parts) &&
        parts.every(
          (p) =>
            p &&
            typeof p.value === 'string' &&
            typeof p.kind === 'string' &&
            typeof p.id === 'string' &&
            (!p.label || typeof p.label === 'string') &&
            (!p.description || typeof p.description === 'string'),
        ) &&
        Array.isArray(notes) &&
        notes.every(
          (n) =>
            n && typeof n.text === 'string' && ['sky', 'mint', 'rose', 'lemon'].includes(n.color),
        )
      )
        return { parts, notes }
    } catch {
      /* Fall back to the original lesson. */
    }
  return {
    parts: entry.layout_json
      ? readBlocks(entry.layout_json).map((b) => ({
          id: b.id,
          kind: 'layout',
          value: '',
          refId: b.id,
          half: b.settings?.span === 'half',
        }))
      : [{ id: 'main', kind: 'body', value: '' }],
    notes: [],
  }
}
export function webLink(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url
  } catch {
    return
  }
}
function videoSource(url: URL) {
  if (url.protocol !== 'https:') return
  const id =
    url.hostname === 'youtu.be'
      ? url.pathname.slice(1)
      : ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)
        ? url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]
        : null
  if (id && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id
  if (['vimeo.com', 'www.vimeo.com'].includes(url.hostname) && /^\/\d+$/.test(url.pathname))
    return 'https://player.vimeo.com/video' + url.pathname
}
export function PartView({ part: p, entry }: { part: Part; entry: Entry }) {
  const url = webLink(p.value)
  switch (p.kind) {
    case 'body':
      return (
        <Markdown
          body={entry.body}
          graph={
            entry.id === 'doc-0' &&
            entry.title === 'Reading commit history' &&
            !entry.body.includes('](data:image/')
          }
        />
      )
    case 'layout':
      return (
        <Blocks
          blocks={readBlocks(entry.layout_json)
            .filter((b) => b.id === p.refId)
            .map((b) => ({ ...b, settings: { ...b.settings, span: 'full' } }))}
          values={JSON.parse(entry.content_json || '{}')}
        />
      )
    case 'callout':
      return (
        <aside>
          <strong>{p.label || 'Remember'}</strong>
          <Markdown body={p.value} />
        </aside>
      )
    case 'accordion':
      return (
        <details className="fold">
          <summary>{p.label || 'Show answer'}</summary>
          <Markdown body={p.value} />
        </details>
      )
    case 'quote':
      return (
        <blockquote>
          <Markdown body={p.value} />
        </blockquote>
      )
    case 'table':
    case 'checklist':
      return <Markdown body={p.value} />
    case 'heading':
      return <h2>{p.value}</h2>
    case 'text':
      return <Markdown body={p.value} />
    case 'divider':
      return <hr />
    case 'image':
      return safeImage(p.value) ? (
        <figure
          style={{
            width: Math.min(100, Math.max(15, Number(p.imageWidth) || 100)) + '%',
            marginInline: p.align === 'center' ? 'auto' : undefined,
            marginLeft: p.align === 'right' ? 'auto' : undefined,
          }}
        >
          <img loading="lazy" src={p.value} alt={p.label || ''} />
          <figcaption>{p.label}</figcaption>
        </figure>
      ) : null
    case 'sticky':
      return (
        <div
          className={
            'paper-card ' +
            (['lemon', 'mint', 'rose', 'sky'].includes(p.color || '') ? p.color : 'lemon')
          }
        >
          <Icon name="push_pin" />
          {p.value}
        </div>
      )
    case 'code':
      return <Code text={p.value} language={p.label} />
    case 'video':
    case 'link': {
      if (!url) return null
      const embed = p.kind === 'video' && videoSource(url)
      return (
        <>
          {embed ? (
            <iframe
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title={p.label || 'Reference video'}
              src={embed}
              allowFullScreen
            />
          ) : p.kind === 'video' &&
            url.protocol === 'https:' &&
            /\.(mp4|webm)$/i.test(url.pathname) ? (
            <video controls preload="none" src={url.href} />
          ) : null}
          <a className="reference-card" href={url.href} target="_blank" rel="noopener noreferrer">
            <Icon name={p.kind === 'video' ? 'play_circle' : 'link'} />
            <span>
              {p.label || url.hostname}
              <small>{p.description || url.hostname}</small>
            </span>
            <Icon name="north_east" />
          </a>
        </>
      )
    }
    default:
      return null
  }
}
export function Canvas({
  entry,
  design = designOf(entry),
  edit,
  overlay,
}: {
  entry: Entry
  design?: Design
  edit?: (p: Part, i: number, node: ReactNode) => ReactNode
  overlay?: ReactNode
}) {
  return (
    <div
      className="doc-canvas prose"
      style={{
        minHeight: Math.max(
          0,
          ...design.notes.map((n) => Math.min(100000, (n.y || 0) + (n.height || 144) + 20)),
        ),
      }}
    >
      {design.parts.map((p, i) => (
        <div
          key={p.id}
          style={{
            ...sectionStyle(p),
            gridColumn: 'span ' + ([2, 3, 4, 6].includes(p.span || 0) ? p.span : p.half ? 3 : 6),
          }}
          className={'doc-part ' + (p.half ? 'pair' : 'wide')}
        >
          {edit ? (
            edit(p, i, <PartView entry={entry} part={p} />)
          ) : (
            <PartView entry={entry} part={p} />
          )}
        </div>
      ))}
      {overlay ||
        design.notes.map((n) => {
          const x = Math.max(0, Math.min(1, n.x || 0)) * 100
          return (
            <div
              className={'posted-note ' + n.color}
              key={n.id}
              style={{
                width: n.width,
                height: n.height,
                top: n.y,
                left: x + '%',
                transform: 'translateX(-' + x + '%) rotate(-1deg)',
              }}
            >
              {n.text}
            </div>
          )
        })}
    </div>
  )
}
