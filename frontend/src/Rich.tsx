import { ReactNodeViewRenderer } from '@tiptap/react'
import { NoteImage, frameTitle } from './NoteImage'
import Image from '@tiptap/extension-image'
import { PicturePicker, safeImage } from './Images'
import { Popover } from 'radix-ui'
import { Hash } from 'lucide-react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { Markdown } from '@tiptap/markdown'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { TableKit } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extension-placeholder'
import { Highlight } from '@tiptap/extension-highlight'
import { common, createLowlight } from 'lowlight'
import { Bold, Italic, Code, Link, Highlighter } from 'lucide-react'
import { useRef, useState } from 'react'

const lowlight = createLowlight(common)
const commands = [
  'Heading 1',
  'Paragraph',
  'Quote',
  'Divider',
  'Image',
  'Heading 2',
  'Heading 3',
  'Bullet list',
  'Numbered list',
  'Task list',
  'Table',
  'Callout',
  'Active recall',
  'Code block',
  'Concept link',
]
type Menu = {
  from: number
  to: number
  x: number
  y: number
  items: string[]
  index: number
}
function slash(e: Editor): Menu | null {
  const { empty, $from, from } = e.state.selection
  const query = $from.parent.textBetween(0, $from.parentOffset).match(/(?:^|\s)\/([\w ]*)$/)
  if (!empty || !query || $from.parent.type.name === 'codeBlock') return null
  const typed = query[1].toLowerCase()
  const aliases: Record<string, string> = {
    h1: 'heading 1',
    h2: 'heading 2',
    h3: 'heading 3',
    number: 'numbered',
    checklist: 'task list',
  }
  const items = commands.filter((c) => c.toLowerCase().includes(aliases[typed] || typed))
  if (!items.length) return null
  const { left, bottom } = e.view.coordsAtPos(from)
  return {
    from: from - query[1].length - 1,
    to: from,
    x: Math.min(left, window.innerWidth - 232),
    y: Math.min(bottom + 6, window.innerHeight - 290),
    items,
    index: 0,
  }
}
function insert(editor: Editor, m: Menu, name: string) {
  const chain = editor.chain().focus().deleteRange({ from: m.from, to: m.to })
  switch (name) {
    case 'Paragraph':
      return chain.setParagraph().run()
    case 'Divider':
      return chain.setHorizontalRule().run()
    case 'Quote':
      return chain.toggleBlockquote().run()
    case 'Image':
      chain.run()
      editor.view.dom.closest('.rich')?.querySelector<HTMLInputElement>('input[type=file]')?.click()
      return true
    case 'Bullet list':
      return chain.toggleBulletList().run()
    case 'Numbered list':
      return chain.toggleOrderedList().run()
    case 'Task list':
      return chain.toggleTaskList().run()
    case 'Table':
      return chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    case 'Code block':
      return chain.toggleCodeBlock().run()
    case 'Callout':
      return chain.setBlockquote().insertContent('[!NOTE] ').run()
    case 'Active recall':
      return chain
        .setBlockquote()
        .insertContent('[!RECALL] Question')
        .setHardBreak()
        .insertContent('Answer')
        .run()
    case 'Concept link':
      return chain
        .insertContent('[[Concept]]')
        .setTextSelection({ from: m.from + 2, to: m.from + 9 })
        .run()
    default:
      return chain.setHeading({ level: Number(name.slice(-1)) as 1 | 2 | 3 }).run()
  }
}
export default function Rich({
  value,
  change,
  defer,
  placeholder,
  diary = false,
}: {
  value: string
  placeholder?: string
  diary?: boolean
} & (
  | { change: (s: string) => void; defer?: never }
  | { defer: (read: () => string) => void; change?: never }
)) {
  const [menu, set] = useState<Menu | null>(null)
  const current = useRef<Menu | null>(null)
  function update(next: Menu | null) {
    current.current = next
    set(next)
  }
  const [edit, setEdit] = useState<{
    concept: boolean
    from: number
    to: number
    value: string
    x: number
    y: number
  } | null>(null)
  const editor = useEditor({
    shouldRerenderOnTransaction: false,
    extensions: [
      StarterKit.configure({ codeBlock: false, link: { openOnClick: false } }),
      Markdown,
      Image.extend({
        ...(diary
          ? {
              draggable: false,
              addNodeView: () => ReactNodeViewRenderer(NoteImage),
            }
          : {}),
        renderHTML({ HTMLAttributes }) {
          return [
            'img',
            {
              ...HTMLAttributes,
              src: safeImage(HTMLAttributes.src) ? HTMLAttributes.src : undefined,
            },
          ]
        },
      }).configure({ allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      CodeBlockLowlight.configure({ lowlight }),
      TableKit,
      Placeholder.configure({
        placeholder: placeholder || 'Start writing, or type / for commands…',
      }),
      Highlight,
    ],
    content: value,
    contentType: 'markdown',
    onUpdate: ({ editor }) => {
      if (defer) defer(() => editor.getMarkdown())
      else change(editor.getMarkdown())
      update(slash(editor))
    },
    onSelectionUpdate: ({ editor }) => update(slash(editor)),
    onBlur: () => update(null),
    editorProps: {
      handleKeyDown: (_, e) => {
        const m = current.current
        if (!m) return false
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          const index = (m.index + (e.key === 'ArrowUp' ? -1 : 1) + m.items.length) % m.items.length
          update({ ...m, index })
          requestAnimationFrame(() =>
            document.querySelector('.slash .selected')?.scrollIntoView({ block: 'nearest' }),
          )
          return true
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          insert(editor!, m, m.items[m.index])
          update(null)
          return true
        }
        if (e.key === 'Escape') {
          e.stopPropagation()
          update(null)
          return true
        }
        return false
      },
    },
  })
  if (!editor) return null
  return (
    <div className="rich prose" spellCheck>
      <BubbleMenu editor={editor} className="bubble" options={{ placement: 'bottom', offset: 8 }}>
        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold />
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic />
        </button>
        <button
          type="button"
          title="Inline code"
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code />
        </button>
        {[false, true].map((concept) => (
          <button
            type="button"
            title={concept ? 'Concept' : 'Link'}
            key={String(concept)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              const { from, to } = editor.state.selection
              const rect = e.currentTarget.getBoundingClientRect()
              setEdit({
                concept,
                from,
                to,
                x: rect.left,
                y: rect.bottom,
                value: concept
                  ? editor.state.doc.textBetween(from, to)
                  : editor.getAttributes('link').href || '',
              })
            }}
          >
            {concept ? <Hash /> : <Link />}
          </button>
        ))}
        <button
          type="button"
          title="Highlight"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          <Highlighter />
        </button>
      </BubbleMenu>
      <PicturePicker
        replace={editor.isActive('image')}
        onPick={(pic) => {
          if (!diary) return editor.chain().focus().setImage(pic).run()
          const { from } = editor.state.selection
          const top =
            editor.view.coordsAtPos(from).top - editor.view.dom.getBoundingClientRect().top
          const title =
            editor.getAttributes('image').title ||
            frameTitle({ x: 0.05, y: Math.max(0, top + 38), width: 260 })
          editor
            .chain()
            .focus()
            .setImage({ ...pic, title })
            .run()
        }}
      />
      <EditorContent editor={editor} />
      {edit && (
        <Popover.Root
          open
          modal
          onOpenChange={(v) => {
            if (!v) setEdit(null)
          }}
        >
          <Popover.Anchor
            virtualRef={{
              current: {
                getBoundingClientRect: () => new DOMRect(edit.x, edit.y, 1, 1),
              },
            }}
          />
          <Popover.Portal>
            <Popover.Content
              className="link-box"
              sideOffset={10}
              collisionPadding={14}
              onCloseAutoFocus={(e) => {
                e.preventDefault()
                editor.commands.focus()
              }}
            >
              {(() => {
                const value = edit.value.trim()
                const valid = edit.concept
                  ? !!value && !/[\[\]\n]/.test(value) && value.length <= 250
                  : URL.canParse(value) && /^https?:\/\//i.test(value)
                function apply() {
                  if (!valid || !edit) return
                  const chain = editor.chain().setTextSelection({ from: edit.from, to: edit.to })
                  if (edit.concept)
                    chain
                      .insertContent({
                        type: 'text',
                        text: '[[' + value + ']]',
                      })
                      .run()
                  else chain.setLink({ href: value }).setTextSelection(edit.to).run()
                  setEdit(null)
                }
                return (
                  <>
                    <label>
                      {edit.concept ? 'Concept name' : 'Link URL'}
                      <input
                        value={edit.value}
                        placeholder={edit.concept ? 'Concept' : 'https://example.com'}
                        onChange={(e) => setEdit({ ...edit, value: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            apply()
                          }
                        }}
                      />
                    </label>
                    {!valid && (
                      <small>
                        {edit.concept
                          ? 'Enter a name without brackets.'
                          : 'Enter an HTTP or HTTPS URL.'}
                      </small>
                    )}
                    <div>
                      {!edit.concept && editor.isActive('link') && (
                        <button
                          type="button"
                          onClick={() => {
                            editor
                              .chain()
                              .setTextSelection({
                                from: edit.from,
                                to: edit.to,
                              })
                              .unsetLink()
                              .run()
                            setEdit(null)
                          }}
                        >
                          Unlink
                        </button>
                      )}
                      <button
                        type="button"
                        className="primary rounded-lg"
                        disabled={!valid}
                        onClick={apply}
                      >
                        Apply
                      </button>
                    </div>
                  </>
                )
              })()}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
      {menu && (
        <div className="slash" style={{ left: menu.x, top: menu.y }}>
          {menu.items.map((item, i) => (
            <button
              key={item}
              type="button"
              className={menu.index === i ? 'selected' : ''}
              onMouseDown={(e) => {
                e.preventDefault()
                insert(editor, menu, item)
                update(null)
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
