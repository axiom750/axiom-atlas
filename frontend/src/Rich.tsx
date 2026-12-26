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
type Menu = { from: number; to: number; x: number; y: number; items: string[]; index: number }
function slash(e: Editor): Menu | null {
  const { empty, $from, from } = e.state.selection
  const query = $from.parent.textBetween(0, $from.parentOffset).match(/(?:^|\s)\/([\w ]*)$/)
  if (!empty || !query || $from.parent.type.name === 'codeBlock') return null
  const items = commands.filter((c) => c.toLowerCase().includes(query[1].toLowerCase()))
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
  placeholder,
}: {
  value: string
  change: (s: string) => void
  placeholder?: string
}) {
  const [menu, set] = useState<Menu | null>(null)
  const current = useRef<Menu | null>(null)
  function update(next: Menu | null) {
    current.current = next
    set(next)
  }
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, link: { openOnClick: false } }),
      Markdown,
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
      change(editor.getMarkdown())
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
    <div className="rich prose">
      <BubbleMenu editor={editor} className="bubble">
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
        <button
          type="button"
          title="Link"
          onClick={() => {
            const href = prompt('Link URL', editor.getAttributes('link').href || 'https://')
            if (href !== null)
              href
                ? editor.chain().focus().setLink({ href }).run()
                : editor.chain().focus().unsetLink().run()
          }}
        >
          <Link />
        </button>
        <button
          type="button"
          title="Highlight"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          <Highlighter />
        </button>
      </BubbleMenu>
      <EditorContent editor={editor} />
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
