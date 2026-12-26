import { useEffect, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  pointerWithin,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { api, defaults, readBlocks, type Layout, type Section, type Block } from './api'
import { Blocks } from './Reading'
import { Button, Modal } from './components/ui'
import { useGuard } from './Writer'

const palette: [string, string, string?, string?][] = [
  ['Lesson hero', 'heading', 'hero', 'Lesson title'],
  [
    'Metadata',
    'text',
    'metadata',
    'Topic: Git\nStack: CLI\nDifficulty: Beginner\nLast reviewed: Today',
  ],
  ['Two columns', 'text', 'split', 'Left column\n---\nRight column'],
  ['Section heading', 'heading'],
  ['Divider', 'divider'],
  ['Concept definition', 'text', 'definition'],
  ['System notes', 'text', 'notes'],
  ['Active recall', 'callout', 'recall', 'Answer to the question in the label'],
  ['Code block', 'code'],
  ['Terminal', 'code', 'terminal'],
  ['Command row', 'code', 'command'],
  ['Info', 'callout', 'info'],
  ['Warning', 'callout', 'warning'],
  ['Best practice', 'callout', 'practice'],
  ['Revision checklist', 'checklist', undefined, 'One task per line'],
  ['Paragraph', 'text'],
]
const starters = [
  { name: 'Study guide', items: [0, 5, 8, 7, 14] },
  { name: 'Command reference', items: [3, 10, 11] },
  { name: 'Working notes', items: [3, 15, 4, 14] },
]
function make(i: number): Block {
  const [label, type, variant, placeholder] = palette[i]
  return {
    id: crypto.randomUUID(),
    type,
    label,
    settings: {
      variant,
      placeholder,
      span: 'full',
      language: variant === 'terminal' ? 'bash' : undefined,
    },
  }
}
function Tool({ index, add }: { index: number; add: () => void }) {
  const d = useDraggable({ id: 'palette:' + index })
  return (
    <button ref={d.setNodeRef} {...d.attributes} {...d.listeners} onClick={add}>
      <GripVertical />
      {palette[index][0]}
      <Plus />
    </button>
  )
}
function Tile({
  b,
  select,
  active,
  after,
}: {
  b: Block
  select: () => void
  active: boolean
  after: boolean
}) {
  const d = useSortable({ id: b.id })
  return (
    <div
      ref={d.setNodeRef}
      style={{ transform: CSS.Translate.toString(d.transform), transition: d.transition }}
      className={
        'tile ' +
        b.settings?.span +
        (active ? ' chosen' : '') +
        (d.isOver ? (after ? ' below' : ' above') : '')
      }
    >
      <button title="Move block" {...d.attributes} {...d.listeners}>
        <GripVertical />
      </button>
      <button onClick={select}>
        <small>
          {b.settings?.variant || b.type} · {b.settings?.span || 'full'}
        </small>
        <strong>
          {b.label}
          {b.settings?.required ? ' *' : ''}
        </strong>
        <span>{b.settings?.initial || b.settings?.placeholder}</span>
      </button>
    </div>
  )
}
function Canvas({ children }: { children: React.ReactNode }) {
  const d = useDroppable({ id: 'end' })
  return (
    <div className="canvas" ref={d.setNodeRef}>
      {children}
      <div className={'drop ' + (d.isOver ? 'above' : '')}>Drop here or select a block</div>
    </div>
  )
}
export default function Studio({ section, close }: { section: Section; close: () => void }) {
  const [layouts, L] = useState<Layout[]>([]),
    [id, I] = useState(''),
    [name, N] = useState(''),
    [blocks, B] = useState<Block[]>([]),
    [selected, S] = useState(''),
    [live, P] = useState(false),
    [dirty, D] = useState(false),
    [busy, A] = useState(false),
    [msg, E] = useState(''),
    [drag, G] = useState(''),
    [after, F] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  useEffect(() => {
    api<Layout[]>('/layouts')
      .then(L)
      .catch((e) => E(e.message))
  }, [])
  const b = blocks.find((x) => x.id === selected)
  function replace(list: Block[]) {
    B(list)
    D(true)
    E('')
  }
  function add(i: number, at = blocks.length) {
    if (blocks.length >= 30) return E('Up to 30 blocks per template.')
    const item = make(i)
    replace([...blocks.slice(0, at), item, ...blocks.slice(at)])
    S(item.id)
  }
  function setting(p: Block['settings']) {
    replace(blocks.map((x) => (x === b ? { ...x, settings: { ...x.settings, ...p } } : x)))
  }
  function drop({ active, over }: DragEndEvent) {
    G('')
    if (!over || active.id === over.id) return
    const index = blocks.findIndex((x) => x.id === over.id)
    const pos = index < 0 ? blocks.length : index + Number(after)
    if (String(active.id).startsWith('palette:')) add(Number(String(active.id).split(':')[1]), pos)
    else {
      const start = blocks.findIndex((x) => x.id === active.id)
      replace(arrayMove(blocks, start, index < 0 ? blocks.length - 1 : index))
    }
  }
  function discard() {
    return !dirty || confirm('Discard unsaved layout changes?')
  }
  function load(key: string) {
    if (!discard()) return
    const l = layouts.find((x) => x.id === key)
    I(key)
    N(l?.name || '')
    B(readBlocks(l?.draft_json))
    S('')
    D(false)
    E('')
    P(false)
  }
  async function save(publish = false) {
    if (busy) return
    if (!name.trim() || !blocks.length || blocks.some((x) => !x.label.trim()))
      return E('Name your template and add labelled blocks.')
    A(true)
    E('')
    try {
      let saved = await api<Layout>('/layouts' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', {
        name,
        section,
        blocks,
      })
      I(saved.id)
      L((old) => [saved, ...old.filter((x) => x.id !== saved.id)])
      if (publish) {
        const result = await api<Layout>('/layouts/' + saved.id + '/publish', 'POST')
        L((old) => [result, ...old.filter((x) => x.id !== result.id)])
      }
      D(false)
      E(publish ? 'Layout published' : 'Draft saved')
    } catch (e) {
      E((e as Error).message)
    } finally {
      A(false)
    }
  }
  useGuard(dirty, () => save())
  return (
    <Modal
      kind="studio"
      title="Template Studio"
      close={() => {
        if (!busy && discard()) close()
      }}
    >
      <div className="studio-bar">
        <select aria-label="Layout" value={id} onChange={(e) => load(e.target.value)}>
          <option value="">New layout</option>
          {layouts
            .filter((l) => l.section === section)
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
                {l.published_json ? ' · Live' : ''}
              </option>
            ))}
        </select>
        <input
          placeholder="Template name"
          maxLength={120}
          value={name}
          onChange={(e) => {
            N(e.target.value)
            D(true)
          }}
        />
        <Button variant="ghost" onClick={() => P(!live)}>
          {live ? 'Edit layout' : 'Live preview'}
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => save()}>
          Save draft
        </Button>
        <Button disabled={busy} onClick={() => save(true)}>
          Publish layout
        </Button>
      </div>
      {msg && <p role="status">{msg}</p>}
      {live ? (
        <div className="prose studio-preview">
          <Blocks blocks={blocks} values={defaults(blocks)} />
          {!blocks.some((b) => b.settings?.initial) && (
            <p>Add default content to preview a filled page.</p>
          )}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={(args) =>
            args.pointerCoordinates
              ? pointerWithin(args).sort((a, b) => Number(a.id === 'end') - Number(b.id === 'end'))
              : closestCenter(args)
          }
          onDragStart={(e) => G(String(e.active.id))}
          onDragCancel={() => G('')}
          onDragMove={(e) => {
            const r = e.active.rect.current.translated,
              o = e.over?.rect
            F(!!(r && o && r.top + r.height / 2 > o.top + o.height / 2))
          }}
          onDragEnd={drop}
        >
          <div className="studio-grid">
            <aside>
              <small>Structure</small>
              {palette.map((p, i) => (
                <div key={p[0]}>
                  {i === 5 && <small>Study blocks</small>}
                  <Tool index={i} add={() => add(i)} />
                </div>
              ))}
            </aside>
            <Canvas>
              {!blocks.length && (
                <div className="starters">
                  <small>Start from a template</small>
                  {starters.map((t) => (
                    <Button
                      variant="outline"
                      key={t.name}
                      onClick={() => {
                        const items = t.items.map(make)
                        replace(items)
                        S(items[0].id)
                        if (!name) N(t.name)
                      }}
                    >
                      {t.name}
                    </Button>
                  ))}
                </div>
              )}
              <SortableContext items={blocks}>
                <div className="blocks">
                  {blocks.map((x) => (
                    <Tile
                      key={x.id}
                      b={x}
                      select={() => S(x.id)}
                      active={x === b}
                      after={
                        drag.startsWith('palette:')
                          ? after
                          : blocks.findIndex((it) => it.id === drag) < blocks.indexOf(x)
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </Canvas>
            <aside>
              <small>Properties</small>
              {!b ? (
                'Choose a block to customize it.'
              ) : (
                <>
                  <label>
                    Label
                    <input
                      value={b.label}
                      maxLength={80}
                      onChange={(e) =>
                        replace(blocks.map((x) => (x === b ? { ...b, label: e.target.value } : x)))
                      }
                    />
                  </label>
                  {b.type !== 'divider' && (
                    <>
                      <label>
                        Width
                        <select
                          value={b.settings?.span || 'full'}
                          onChange={(e) => setting({ span: e.target.value as 'full' | 'half' })}
                        >
                          <option value="full">Full</option>
                          <option value="half">Half</option>
                        </select>
                      </label>
                      {b.type === 'code' && (
                        <label>
                          Language
                          <input
                            maxLength={40}
                            value={b.settings?.language || ''}
                            onChange={(e) => setting({ language: e.target.value })}
                          />
                        </label>
                      )}
                      <label>
                        Placeholder
                        <input
                          value={b.settings?.placeholder || ''}
                          maxLength={300}
                          onChange={(e) => setting({ placeholder: e.target.value })}
                        />
                      </label>
                      <label>
                        Default content
                        <textarea
                          rows={5}
                          value={b.settings?.initial || ''}
                          onChange={(e) => setting({ initial: e.target.value })}
                        />
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={!!b.settings?.required}
                          onChange={(e) => setting({ required: e.target.checked })}
                        />{' '}
                        Required
                      </label>
                    </>
                  )}
                  <Button variant="ghost" onClick={() => replace(blocks.filter((x) => x !== b))}>
                    <Trash2 /> Remove
                  </Button>
                </>
              )}
            </aside>
          </div>
          <DragOverlay dropAnimation={null}>
            {drag && (
              <div className="lift">
                {drag.startsWith('palette:')
                  ? palette[Number(drag.split(':')[1])][0]
                  : blocks.find((x) => x.id === drag)?.label}
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}
    </Modal>
  )
}
