import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { ChevronRight, House, Search, Wrench } from 'lucide-react'
import { categories, tools, type ToolConfig } from '@/config/tools'
import { cn } from '@/lib/utils'
import type { RootState } from '@/store'
import { toolsById } from '@/utils/toolLists'
import { searchShortcut } from '@/lib/shortcut'
import FooterLinks from './FooterLinks'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-md px-3 py-1.5 text-sm transition-colors',
    isActive ? 'bg-accent font-medium text-accent-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
  )

function Group({ title, links, open, onToggle, onNavigate }: {
  title: string
  links: ToolConfig[]
  open: boolean
  onToggle: () => void
  onNavigate?: () => void
}) {
  return (
    <div>
      <button
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
        onClick={onToggle}
      >
        <span className="flex-1">{title}</span>
        <span className="text-xs text-muted-foreground">{links.length}</span>
        <ChevronRight aria-hidden className={cn('h-4 w-4 text-muted-foreground transition-transform', open && 'rotate-90')} />
      </button>
      {open && (
        <ul className="mb-1 ml-3 border-l pl-1">
          {links.map((tool) => (
            <li key={tool.id}>
              <NavLink to={tool.path} end className={linkClass} onClick={onNavigate}>
                <tool.icon aria-hidden className="h-4 w-4 shrink-0" />
                <span>{tool.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Sidebar({ onSearch, onNavigate, className }: {
  onSearch: () => void
  onNavigate?: () => void
  className?: string
}) {
  const { pathname } = useLocation()
  const { recent, starred } = useSelector((state: RootState) => state.toolLists)
  const current = tools.find((t) => t.path === pathname.replace(/\/$/, ''))?.category
  // Groups the user has opened or closed; the rest are open only if they hold the current tool.
  const [toggled, setToggled] = useState<Record<string, boolean>>({})

  const groups = [
    { title: 'Starred', links: toolsById(tools, starred) },
    { title: 'Recent', links: toolsById(tools, recent) },
    ...categories.map((title) => ({ title, links: tools.filter((t) => t.category === title) })),
  ].filter((group) => group.links.length > 0)

  return (
    <aside className={cn('flex w-64 shrink-0 flex-col bg-background', className)}>
      <Link to="/" className="flex h-14 shrink-0 items-center gap-2 border-b px-4 text-sm font-semibold tracking-tight" onClick={onNavigate}>
        <Wrench aria-hidden className="h-5 w-5" />
        SamaKit
      </Link>
      <div className="space-y-1 p-2">
        <button
          className="flex h-9 w-full items-center gap-2 rounded-md border px-3 text-sm text-muted-foreground hover:bg-accent"
          onClick={onSearch}
        >
          <Search aria-hidden className="h-4 w-4" />
          <span className="flex-1 text-left">Search tools</span>
          <kbd className="rounded border px-1.5 text-xs">{searchShortcut}</kbd>
        </button>
        <NavLink to="/" end className={linkClass} onClick={onNavigate}>
          <House aria-hidden className="h-4 w-4" />
          Home
        </NavLink>
      </div>
      <nav aria-label="Tools" className="flex-1 space-y-0.5 overflow-y-auto border-t p-2">
        {groups.map(({ title, links }) => {
          const open = toggled[title] ?? title === current
          return (
            <Group
              key={title}
              title={title}
              links={links}
              open={open}
              onToggle={() => setToggled({ ...toggled, [title]: !open })}
              onNavigate={onNavigate}
            />
          )
        })}
      </nav>
      <FooterLinks className="px-4 py-3" onNavigate={onNavigate} />
    </aside>
  )
}
