import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, House, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categories, tools } from '@/config/tools'
import { searchTools } from '@/utils/toolSearch'
import { Button } from './ui/button'
import { ScrollArea } from './ui/scroll-area'

const narrow = window.matchMedia('(max-width: 639px)')

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(narrow.matches)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const focusSearch = useRef(false)
  const navigate = useNavigate()

  const searching = !collapsed && query.trim() !== ''
  const home = { id: 'home', label: 'Home', icon: House, path: '/' }
  const results = searching ? searchTools(tools, query) : []
  // Search results are one list, best match first. Otherwise the tools are grouped.
  const sections = searching
    ? [{ title: '', links: results }]
    : [
        { title: '', links: [home] },
        ...categories.map((title) => ({ title, links: tools.filter((t) => t.category === title) })),
      ]

  // The box does not exist while collapsed, so focus it once it has appeared.
  useEffect(() => {
    if (!collapsed && focusSearch.current) searchRef.current?.focus()
    focusSearch.current = false
  }, [collapsed])

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setQuery('')
    if (e.key === 'Enter' && results[0]) {
      navigate(results[0].path)
      setQuery('')
    }
  }

  // Follow the window across the breakpoint; the button still overrides in between.
  useEffect(() => {
    const onChange = (e: MediaQueryListEvent) => setCollapsed(e.matches)
    narrow.addEventListener('change', onChange)
    return () => narrow.removeEventListener('change', onChange)
  }, [])

  return (
    <aside
      className={cn(
        'flex shrink-0 flex-col border-r bg-background transition-all duration-300',
        collapsed ? 'w-16' : 'w-56'
      )}
    >
      {/* Logo area */}
      <div className="flex h-14 items-center border-b px-3">
        {!collapsed && (
          <span className="text-sm font-semibold tracking-tight">SamaKit</span>
        )}
        <Button
          variant="ghost"
          size="icon"
          className={cn('ml-auto h-8 w-8', collapsed && 'mx-auto')}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Search */}
      <div className="px-2 pt-3">
        {collapsed ? (
          <Button
            variant="ghost"
            size="icon"
            className="w-full"
            aria-label="Search tools"
            title="Search tools"
            onClick={() => {
              focusSearch.current = true
              setCollapsed(false)
            }}
          >
            <Search className="h-5 w-5" />
          </Button>
        ) : (
          <input
            ref={searchRef}
            type="search"
            aria-label="Search tools"
            placeholder="Search tools"
            spellCheck={false}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onSearchKey}
          />
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="flex flex-col gap-1">
          {sections.map(({ title, links }) => (
            <div key={title || links[0]?.id} role={title ? 'group' : undefined} aria-label={title || undefined} className="flex flex-col gap-1">
              {/* Collapsed, there is no room for a name, so a line marks the next group. */}
              {title &&
                (collapsed ? (
                  <div aria-hidden className="mx-2 my-1 border-t" />
                ) : (
                  <div aria-hidden className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {title}
                  </div>
                ))}
              {links.map((tool) => (
                <NavLink
                  key={tool.id}
                  to={tool.path}
                  end
                  onClick={() => setQuery('')}
                  title={collapsed ? tool.label : undefined}
                  aria-label={tool.label}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                      collapsed && 'justify-center px-2'
                    )
                  }
                >
                  <tool.icon className="h-5 w-5 shrink-0" />
                  {!collapsed && <span>{tool.label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
          {searching && results.length === 0 && (
            <p role="status" className="px-3 py-2 text-sm text-muted-foreground">No tools found</p>
          )}
        </nav>
      </ScrollArea>
    </aside>
  )
}
