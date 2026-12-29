// A shaped float reserves space for the sticky notes without changing the Markdown document.
export function wrapDiaryText(paper: HTMLDivElement) {
  const editor = paper.querySelector<HTMLElement>('.tiptap')
  // Reserve the float before TipTap attaches its editable node.
  const area = (editor ?? paper.querySelector('.rich') ?? paper).getBoundingClientRect()
  const width = Math.max(0, area.width - 6)
  const clamp = (value: number) => Math.min(width, Math.max(0, value))
  const stickies = Array.from(paper.querySelectorAll('.sticky-paper'), (sticky) => {
    const rect = sticky.getBoundingClientRect()
    return {
      start: Math.max(0, Math.floor(rect.top - area.top - 14)),
      end: Math.max(0, Math.ceil(rect.bottom - area.top + 12)),
      left: clamp(Math.floor(rect.left - area.left - 15)),
      right: clamp(Math.ceil(rect.right - area.left + 13)),
    }
  }).filter((sticky) => sticky.end > sticky.start)
  if (!width || !stickies.length) {
    paper.style.removeProperty('--diary-wrap-height')
    return
  }

  const edges = Array.from(
    new Set([0, ...stickies.flatMap(({ start, end }) => [start, end])]),
  ).sort((a, b) => a - b)
  const minLine = Math.min(120, width)
  const bands = edges.slice(0, -1).map((top, i) => {
    const bottom = edges[i + 1]
    const active = stickies.filter((sticky) => sticky.start < bottom && sticky.end > top)
    const left = Math.max(0, ...active.map((sticky) => sticky.right))
    const right = Math.max(0, ...active.map((sticky) => width - sticky.left))
    return {
      top,
      bottom,
      left: left > width - minLine ? width : left,
      right: right > width - minLine ? width : right,
    }
  })
  const areaTaken = (side: 'left' | 'right') =>
    bands.reduce((sum, band) => sum + (band.bottom - band.top) * band[side], 0)
  const side = areaTaken('left') <= areaTaken('right') ? 'left' : 'right'
  const edge = side === 'left' ? 0 : width
  const height = edges[edges.length - 1]
  const points = bands.flatMap((band) => {
    const x = side === 'left' ? band.left : width - band.right
    return [`${x}px ${band.top}px`, `${x}px ${band.bottom}px`]
  })
  paper.style.setProperty('--diary-wrap-height', height + 'px')
  paper.style.setProperty('--diary-wrap-side', side)
  paper.style.setProperty(
    '--diary-wrap-shape',
    `polygon(${edge}px 0px, ${points.join(', ')}, ${edge}px ${height}px)`,
  )
}
