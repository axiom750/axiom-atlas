import { useState } from 'react'
import { Popover } from 'radix-ui'
import { ChevronDown, ArrowUpRight } from 'lucide-react'
import { courseHref, courseOrder } from './courses'
import { references } from './DocumentationTopics'

export function DocumentationNav({ topics }: { topics: { name: string; href: string }[] }) {
  const [open, setOpen] = useState('')
  const menus = [
    {
      name: 'Learn',
      links: courseOrder.map((name) => ({ name: name + ' course', href: courseHref(name) })),
    },
    { name: 'Topics', links: topics },
    {
      name: 'Resources',
      links: courseOrder.map((topic) => ({
        name: references[topic].label,
        href: references[topic].href,
      })),
    },
  ]
  return (
    <nav className="doc-nav" aria-label="Documentation navigation">
      {menus.map(({ name, links }) => (
        <Popover.Root
          key={name}
          open={open === name}
          onOpenChange={(value) => setOpen(value ? name : '')}
        >
          <Popover.Trigger>
            {name}
            <ChevronDown />
          </Popover.Trigger>
          <Popover.Content
            aria-label={name}
            className="doc-menu"
            align="start"
            sideOffset={10}
            collisionPadding={12}
          >
            {links.map((link) => (
              <a key={link.name} href={link.href} onClick={() => setOpen('')}>
                {link.name}
                {name === 'Resources' && <ArrowUpRight />}
              </a>
            ))}
          </Popover.Content>
        </Popover.Root>
      ))}
    </nav>
  )
}
