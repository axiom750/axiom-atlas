import { sectionStyle } from './SectionStyle'
import { safeImage } from './Images'
import { toast } from 'sonner'
import { createPortal } from 'react-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import DOMPurify from 'dompurify'
import { Marked } from 'marked'
const marked = new Marked({
  renderer: {
    image: ({ href, text }) =>
      safeImage(href)
        ? '<img loading="lazy" decoding="async" src="' +
          href +
          '" alt="' +
          text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;') +
          '">'
        : text.replaceAll('<', '&lt;'),
    html: ({ text }) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
  },
})
import { Copy, Terminal, Info, TriangleAlert, BadgeCheck } from 'lucide-react'
import { route, type Block, type Values } from './api'

export function Code({ text, language }: { text: string; language?: string }) {
  return (
    <div className="code">
      <div>
        <Terminal className="badge-icon" />
        {language || 'Terminal'}
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              toast.success('Code copied')
            } catch {
              toast.error('Clipboard unavailable. Select the code to copy it.')
            }
          }}
          type="button"
        >
          <Copy /> Copy
        </button>
      </div>
      <pre>
        <code>{text}</code>
      </pre>
    </div>
  )
}
export function GitGraph() {
  return (
    <figure className="graph">
      <svg
        viewBox="0 0 620 186"
        role="img"
        aria-label="Git history. A feature branch diverges from main and merges back."
      >
        <g fill="none" strokeWidth="3.5" strokeLinecap="round">
          <path d="M66 60H548" stroke="#7963e8" />
          <path d="M164 60C214 60 188 130 246 130H374C432 130 406 60 456 60" stroke="#13ae93" />
        </g>
        {[66, 164, 310, 456, 548, 246, 374].map((x, i) => (
          <g key={x} transform={'translate(' + x + ' ' + (i < 5 ? 60 : 130) + ')'}>
            <circle
              r="10"
              fill="var(--paper)"
              stroke={i < 5 ? '#7963e8' : '#13ae93'}
              strokeWidth="3"
            />
            <circle r="4" fill={i < 5 ? '#7963e8' : '#13ae93'} />
          </g>
        ))}
        <g textAnchor="middle" fontSize="12" fontFamily="JetBrains Mono">
          <rect x="515" y="12" width="66" height="25" rx="7" fill="#7963e8" fillOpacity=".13" />
          <text x="548" y="29" fill="var(--accent)">
            main
          </text>
          <rect x="272" y="145" width="76" height="26" rx="7" fill="#13ae93" fillOpacity=".13" />
          <text x="310" y="162" fill="var(--green)">
            feature
          </text>
          <g fill="var(--muted)">
            <text x="66" y="92">
              initial
            </text>
            <text x="164" y="33">
              branch
            </text>
            <text x="456" y="33">
              merge
            </text>
            <text x="548" y="92">
              HEAD
            </text>
          </g>
        </g>
      </svg>
    </figure>
  )
}
export function Markdown({ body, graph = false }: { body: string; graph?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [snippets, setSnippets] = useState<
    { mount: HTMLElement; language?: string; text: string }[]
  >([])
  useLayoutEffect(() => {
    if (graph) return
    const host = ref.current!
    // Treat the source as untrusted text even for admin previews.
    const html = marked.parse(body, { async: false, breaks: true })
    host.innerHTML = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'p',
        'br',
        'hr',
        'em',
        'strong',
        'del',
        'mark',
        'a',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'blockquote',
        'ul',
        'ol',
        'li',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
        'pre',
        'code',
        'input',
        'img',
      ],
      ALLOWED_ATTR: [
        'alt',
        'loading',
        'decoding',
        'src',
        'href',
        'title',
        'class',
        'disabled',
        'checked',
        'type',
        'start',
      ],
    })
    host.querySelectorAll('input').forEach((i) => {
      i.type = 'checkbox'
      i.disabled = true
    })
    const snippets = Array.from(host.querySelectorAll('pre'), (pre) => {
      const code = pre.querySelector('code')
      const mount = document.createElement('div')
      pre.replaceWith(mount)
      return {
        mount,
        language: code?.className.replace('language-', ''),
        text: (code?.textContent || '').replace(/\n$/, ''),
      }
    })
    setSnippets(snippets)
    host.querySelectorAll('blockquote').forEach((q) => {
      const p = q.querySelector('p')
      if (!p) return
      if (p.textContent.startsWith('[!NOTE]')) {
        p.firstChild!.textContent = p.firstChild!.textContent?.replace('[!NOTE]', 'Note · ') || ''
      }
      if (p.textContent.startsWith('[!RECALL]')) {
        const [question, ...answer] = p.innerText.replace('[!RECALL]', '').trim().split('\n')
        const d = document.createElement('details'),
          s = document.createElement('summary')
        s.textContent = question
        d.append(s, answer.join('\n'))
        p.remove()
        d.append(...q.childNodes)
        q.replaceWith(d)
      }
    })
    const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT)
    const nodes: Node[] = []
    while (walk.nextNode()) nodes.push(walk.currentNode)
    for (const n of nodes) {
      if (n.parentElement?.closest('pre,code,a,button')) continue
      const parts = (n.textContent || '').split(/(\[\[[^\]\n]+\]\]|==[^=\n]+==)/g)
      if (parts.length === 1) continue
      const frag = document.createDocumentFragment()
      parts.forEach((v, i) => {
        if (!(i % 2)) {
          frag.append(v)
          return
        }
        const name = v.slice(2, -2)
        if (v.startsWith('==')) {
          const mark = document.createElement('mark')
          mark.textContent = name
          frag.append(mark)
        } else {
          const a = document.createElement('button')
          a.type = 'button'
          a.textContent = name
          a.className = 'concept'
          a.onclick = () => route('directory', undefined, name)
          frag.append(a)
        }
      })
      n.parentNode?.replaceChild(frag, n)
    }
  }, [body, graph])
  if (graph) {
    const [intro, ...rest] = body.split(/\r?\n\r?\n/)
    return (
      <>
        <Markdown body={intro} />
        <GitGraph />
        <Markdown body={rest.join('\n\n')} />
      </>
    )
  }
  return (
    <>
      <div ref={ref} className="markdown" />
      {snippets.map(({ mount, text, language }) =>
        createPortal(<Code text={text} language={language} />, mount),
      )}
    </>
  )
}
export function Blocks({ blocks, values }: { blocks: Block[]; values: Values }) {
  return (
    <div className="blocks">
      {blocks.map((b) => {
        const v = values[b.id] || '',
          kind = b.settings?.variant || b.type
        if (kind === 'divider') return <hr key={b.id} />
        if (!v.trim()) return null
        const md = <Markdown body={v} />
        const lines = v.split('\n')
        return (
          <section
            key={b.id}
            style={sectionStyle(b.settings)}
            className={kind + ' ' + (b.settings?.span || 'full')}
          >
            {kind === 'hero' || kind === 'heading' ? (
              <h2>{v}</h2>
            ) : kind === 'recall' ? (
              <details>
                <summary>{b.label}</summary>
                {md}
              </details>
            ) : kind === 'metadata' ? (
              <dl>
                {lines.map((line, i) => {
                  const [key, ...rest] = line.split(':')
                  return (
                    <div key={i}>
                      <dt>{key}</dt>
                      <dd>{rest.join(':')}</dd>
                    </div>
                  )
                })}
              </dl>
            ) : kind === 'split' ? (
              <div className="split">
                {v.split(/^---\s*$/m, 2).map((part, i) => (
                  <Markdown key={i} body={part} />
                ))}
              </div>
            ) : b.type === 'code' ? (
              <Code language={b.settings?.language || b.label} text={v} />
            ) : b.type === 'checklist' ? (
              <Markdown
                body={lines
                  .map((l) => l.replace(/^[-*] /, '').replace(/^(?!\[[xX ]\])/, '[ ] '))
                  .map((l) => '- ' + l)
                  .join('\n')}
              />
            ) : b.type === 'callout' ? (
              <aside>
                <strong>
                  {kind === 'warning' ? (
                    <TriangleAlert className="badge-icon" />
                  ) : kind === 'practice' ? (
                    <BadgeCheck className="badge-icon" />
                  ) : (
                    <Info className="badge-icon" />
                  )}
                  {b.label}
                </strong>
                {md}
              </aside>
            ) : (
              <>
                {b.settings?.variant && <h3>{b.label}</h3>}
                {md}
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}
