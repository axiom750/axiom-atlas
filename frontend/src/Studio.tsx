import { StyleFields, Viewport } from './SectionStyle'
import { PicturePicker, pictureMarkdown } from './Images'
import { ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Choice, useDecision } from './components/ui'
import {
  LayoutTemplate,
  Heading1,
  ListTree,
  Columns2,
  Heading2,
  Minus,
  BookOpen,
  Network,
  Brain,
  Code,
  Terminal,
  SquareTerminal,
  Info,
  TriangleAlert,
  BadgeCheck,
  ListChecks,
  Pilcrow,
} from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'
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
import { SortableContext, useSortable, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { GripVertical, Plus, Trash2 } from 'lucide-react'
import { api, defaults, readBlocks, type Layout, type Section, type Block } from './api'
import { Blocks } from './Reading'
import { Button } from './components/ui'
import { useGuard, type LeaveRef } from './Writer'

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
  ['Image', 'text'],
]
const starters = [
  { name: 'Study guide', items: [0, 5, 8, 7, 14] },
  { name: 'Command reference', items: [3, 10, 11] },
  { name: 'Working notes', items: [3, 15, 4, 14] },
]
function make(i: number): Block {
  const [label, type, variant, placeholder] = palette[i]
  return {
    id: (label === 'Image' ? 'image-' : '') + crypto.randomUUID(),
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
const icons = [
  Heading1,
  ListTree,
  Columns2,
  Heading2,
  Minus,
  BookOpen,
  Network,
  Brain,
  Code,
  Terminal,
  SquareTerminal,
  Info,
  TriangleAlert,
  BadgeCheck,
  ListChecks,
  Pilcrow,
  ImagePlus,
]
function Tool({ index, add }: { index: number; add: () => void }) {
  const Icon = icons[index]
  const d = useDraggable({ id: 'palette:' + index })
  return (
    <button ref={d.setNodeRef} {...d.attributes} {...d.listeners} onClick={add}>
      <Icon className="badge-icon" />
      {palette[index][0]}
      <Plus />
    </button>
  )
}
type Edge = 'above' | 'below' | 'left' | 'right'

function DropZone({ id, edge }: { id: string; edge: Edge }) {
  const { setNodeRef, isOver } = useDroppable({ id: edge + ':' + id })
  return (
    <div
      ref={setNodeRef}
      aria-hidden="true"
      className={'snap-zone snap-' + edge + (isOver ? ' targeted' : '')}
    >
      {(edge === 'left' || edge === 'right') && !isOver && <Plus className="snap-icon" />}
      {isOver && (
        <span>
          {edge === 'above' || edge === 'below' ? 'Insert ' : 'Place '}
          {edge}
        </span>
      )}
    </div>
  )
}

function Tile({
  b,
  select,
  active,
  split,
}: {
  b: Block
  select: () => void
  active: boolean
  split: boolean
}) {
  const d = useSortable({ id: b.id })
  return (
    <div
      ref={d.setNodeRef}
      className={
        'tile ' +
        b.settings?.span +
        (active ? ' chosen' : '') +
        (d.isDragging ? ' moving' : '') +
        (split ? ' can-split' : '')
      }
    >
      {!d.isDragging && (
        <>
          <DropZone id={b.id} edge="above" />
          <DropZone id={b.id} edge="below" />
          {split && (
            <>
              <DropZone id={b.id} edge="left" />
              <DropZone id={b.id} edge="right" />
            </>
          )}
        </>
      )}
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
        <span>
          {b.id.startsWith('image-') ? 'Image' : b.settings?.initial || b.settings?.placeholder}
        </span>
      </button>
    </div>
  )
}
// A full-width block ends the current row, even when its left cell is the only one used.
function emptyCells(blocks: Block[]) {
  const slots = new Set<string>()
  let left: Block | undefined
  for (const block of blocks) {
    if (block.settings?.span === 'half') {
      left = left ? undefined : block
    } else {
      if (left) slots.add(left.id)
      left = undefined
    }
  }
  if (left) slots.add(left.id)
  return slots
}

function EmptyCell({
  left,
  selected,
  move,
}: {
  left: Block
  selected?: Block
  move: (block: Block) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: 'beside:' + left.id })
  const canMove = selected && selected !== left && selected.type !== 'divider'
  return (
    <button
      type="button"
      ref={setNodeRef}
      className={'half empty-cell' + (isOver ? ' over' : '')}
      aria-disabled={!canMove}
      onClick={() => canMove && move(selected)}
    >
      {canMove ? 'Place ' + selected.label + ' here' : 'Drag a block here to pair it'}
    </button>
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
export default function Studio({
  section,
  initial,
  close,
  leave,
}: {
  leave: LeaveRef
  initial?: Layout
  section: Section
  close: () => void
}) {
  const [layouts, L] = useState<Layout[]>([]),
    [id, I] = useState(initial?.id || ''),
    [name, N] = useState(initial?.name || ''),
    [blocks, B] = useState<Block[]>(() => readBlocks(initial?.draft_json)),
    [selected, S] = useState(''),
    [live, P] = useState(false),
    [dirty, D] = useState(false),
    [busy, A] = useState(false),
    [drag, G] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  useEffect(() => {
    api<Layout[]>('/layouts')
      .then(L)
      .catch((e) => toast.error(e.message))
  }, [])
  const [size, resizePreview] = useState('100%')
  const b = blocks.find((x) => x.id === selected)
  const slots = emptyCells(blocks)
  function replace(list: Block[]) {
    B(list)
    D(true)
  }
  function add(i: number, at = blocks.length) {
    if (blocks.length >= 30) return toast.error('Up to 30 blocks per template.')
    const item = make(i)
    replace([...blocks.slice(0, at), item, ...blocks.slice(at)])
    S(item.id)
  }
  function setting(p: Block['settings']) {
    replace(blocks.map((x) => (x === b ? { ...x, settings: { ...x.settings, ...p } } : x)))
  }
  const draggedType = drag.startsWith('palette:')
    ? palette[Number(drag.split(':')[1])][1]
    : blocks.find((x) => x.id === drag)?.type
  // Existing pairs stay together when another block is inserted above or below.
  const mates = new Map<string, string>()
  for (let i = 0; i < blocks.length - 1; i++) {
    const first = blocks[i],
      second = blocks[i + 1]
    if (first.settings?.span === 'half' && second.settings?.span === 'half') {
      mates.set(first.id, second.id)
      mates.set(second.id, first.id)
      i++
    }
  }
  function place(target: string, item: Block, edge: Edge) {
    if (item.id === target) return
    const side = edge === 'left' || edge === 'right'
    if (side && item.type === 'divider') return toast.error('Dividers span the full row.')
    const resize = (block: Block, span: 'full' | 'half'): Block => ({
      ...block,
      settings: { ...block.settings, span },
    })
    const list = blocks
      .filter((x) => x.id !== item.id)
      .map((x) => (x.id === mates.get(item.id) ? resize(x, 'full') : x))
    if (list.length >= 30) return toast.error('Up to 30 blocks per template.')
    const index = list.findIndex((x) => x.id === target)
    if (side) {
      if (index < 0) return
      list[index] = resize(list[index], 'half')
      list.splice(index + Number(edge === 'right'), 0, resize(item, 'half'))
    } else {
      const mate = list.findIndex((x) => x.id === mates.get(target))
      const other = mate < 0 ? index : mate
      const pos =
        index < 0
          ? list.length
          : edge === 'above'
            ? Math.min(index, other)
            : Math.max(index, other) + 1
      list.splice(pos, 0, resize(item, 'full'))
    }
    replace(list)
    S(item.id)
  }
  function drop({ active, over }: DragEndEvent) {
    G('')
    if (!over || active.id === over.id) return
    const item = String(active.id).startsWith('palette:')
      ? make(Number(String(active.id).split(':')[1]))
      : blocks.find((x) => x.id === active.id)
    if (!item) return
    const [zone, target] = String(over.id).split(':')
    if (target) place(target, item, zone === 'beside' ? 'right' : (zone as Edge))
    else
      place(
        zone,
        item,
        blocks.indexOf(item) > blocks.findIndex((x) => x.id === zone) ? 'above' : 'below',
      )
  }
  const { ask, dialog } = useDecision()
  function discard(run: () => void) {
    if (busy) return
    if (!dirty) return run()
    ask({
      title: 'Discard layout changes?',
      detail: 'Your last saved draft will stay intact. Unsaved edits will be lost.',
      action: 'Discard changes',
      run,
    })
  }
  function load(key: string) {
    const l = layouts.find((x) => x.id === key)
    I(key)
    N(l?.name || '')
    B(readBlocks(l?.draft_json))
    S('')
    D(false)

    P(false)
  }
  async function save(publish = false) {
    if (busy) return
    if (!name.trim() || !blocks.length || blocks.some((x) => !x.label.trim()))
      return void toast.error('Name your template and add labelled blocks.')
    A(true)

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
      toast.success(publish ? 'Layout published' : 'Draft saved')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      A(false)
    }
  }
  useGuard(() => {
    if (!dialog) void save()
  })
  useEffect(() => {
    leave.current = discard
    return () => {
      leave.current = null
    }
  })
  return (
    <section className="studio inline-studio">
      <div className="editor-bar">
        <strong>Template Studio</strong>
        <Button variant="ghost" onClick={() => discard(close)}>
          Close
        </Button>
      </div>
      <div className="studio-bar">
        <LayoutTemplate className="badge-icon" />
        <Choice
          label="Layout"
          value={id}
          onChange={(key) => discard(() => load(key))}
          options={[
            ['', 'New layout'],
            ...layouts
              .filter((l) => l.section === section)
              .map((l) => [l.id, l.name + (l.published_json ? ' (Live)' : '')] as [string, string]),
          ]}
        />
        <input
          placeholder="Template name"
          maxLength={120}
          value={name}
          onChange={(e) => {
            N(e.target.value)
            D(true)
          }}
        />
        {live && <Viewport size={size} set={resizePreview} />}
        <Button variant="ghost" onClick={() => P(!live)}>
          {live ? 'Edit layout' : 'Live preview'}
        </Button>
        <Button variant="outline" disabled={busy} onClick={() => save()}>
          Save draft
        </Button>
        <Button
          disabled={busy}
          onClick={() =>
            ask({
              title: 'Publish layout?',
              detail:
                'Save these changes and make this version available for new pages. Existing pages keep their layouts.',
              action: 'Publish',
              publish: true,
              run: () => save(true),
            })
          }
        >
          Publish layout
        </Button>
      </div>
      {dialog}
      {live ? (
        <div className="prose studio-preview" style={{ maxWidth: size }}>
          <Blocks blocks={blocks} values={defaults(blocks)} />
          {!blocks.some((b) => b.settings?.initial) && (
            <p>Add default content to preview a filled page.</p>
          )}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={(args) => {
            if (!args.pointerCoordinates)
              return closestCenter({
                ...args,
                droppableContainers: args.droppableContainers.filter(
                  (c) => !String(c.id).includes(':'),
                ),
              })
            const hits = pointerWithin(args)
            const edge =
              hits.find((hit) => /^(left|right):/.test(String(hit.id))) ??
              hits.find((hit) => String(hit.id).includes(':'))
            const tile = hits.find((hit) => hit.id !== 'end')
            return edge ? [edge] : tile ? [tile] : hits
          }}
          onDragStart={(e) => G(String(e.active.id))}
          onDragCancel={() => G('')}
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
                    <Fragment key={x.id}>
                      <Tile
                        b={x}
                        select={() => S(x.id)}
                        active={x === b}
                        split={
                          x.type !== 'divider' &&
                          draggedType !== 'divider' &&
                          (!mates.has(x.id) || mates.get(x.id) === drag)
                        }
                      />
                      {slots.has(x.id) && (
                        <EmptyCell
                          left={x}
                          selected={b}
                          move={(item) => place(x.id, item, 'right')}
                        />
                      )}
                    </Fragment>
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
                        <Choice
                          label="Width"
                          value={b.settings?.span || 'full'}
                          options={[
                            ['full', 'Full'],
                            ['half', 'Half'],
                          ]}
                          onChange={(v) => setting({ span: v as 'full' | 'half' })}
                        />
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
                      {b.id.startsWith('image-') ? (
                        <PicturePicker
                          replace={!!b.settings?.initial}
                          onPick={(pic) => setting({ initial: pictureMarkdown(pic) })}
                        />
                      ) : (
                        <label>
                          Default content
                          <textarea
                            rows={5}
                            value={b.settings?.initial || ''}
                            onChange={(e) => setting({ initial: e.target.value })}
                          />
                        </label>
                      )}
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
                  <details>
                    <summary>Block style</summary>
                    <StyleFields value={b.settings || {}} change={setting} />
                  </details>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (blocks.length >= 30) return toast.error('Up to 30 blocks per template.')
                      const copy = { ...b, id: crypto.randomUUID() }
                      const next = blocks.slice()
                      next.splice(next.indexOf(b) + 1, 0, copy)
                      replace(next)
                      S(copy.id)
                    }}
                  >
                    Duplicate block
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      ask({
                        title: 'Remove block?',
                        detail: 'Remove “' + b.label + '” and its settings from this draft?',
                        action: 'Remove block',
                        run: () => {
                          replace(blocks.filter((x) => x !== b))
                          S('')
                        },
                      })
                    }
                  >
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
    </section>
  )
}
