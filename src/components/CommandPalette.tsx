import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { tools } from '@/config/tools'
import { cn } from '@/lib/utils'
import { searchTools } from '@/utils/toolSearch'
import Modal from './Modal'

/** Search for a tool from any page: type, move with the arrows, press Enter. */
export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const results = searchTools(tools, query)

  const open = (path: string) => {
    navigate(path)
    onClose()
  }

  const move = (to: number) => {
    setActive(to)
    document.getElementById(`palette-${results[to]?.id}`)?.scrollIntoView({ block: 'nearest' })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      if (results.length) move((active + step + results.length) % results.length)
    }
    if (e.key === 'Enter' && results[active]) open(results[active].path)
  }

  return (
    <Modal label="Search tools" onClose={onClose} className="mt-[12vh] w-[min(36rem,calc(100%-2rem))] rounded-xl">
      <div className="flex items-center gap-3 border-b px-4">
        <Search aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          role="combobox"
          aria-label="Search tools"
          aria-expanded
          aria-controls="palette-list"
          aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
          placeholder="Search tools"
          spellCheck={false}
          className="h-12 w-full bg-transparent text-sm outline-none"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKey}
        />
      </div>
      <ul id="palette-list" role="listbox" aria-label="Tools" className="max-h-[50vh] overflow-y-auto p-2">
        {results.map((tool, i) => (
          <li
            key={tool.id}
            id={`palette-${tool.id}`}
            role="option"
            aria-selected={i === active}
            className={cn('flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm', i === active && 'bg-accent')}
            onMouseMove={() => setActive(i)}
            onClick={() => open(tool.path)}
          >
            <tool.icon aria-hidden className="h-4 w-4 shrink-0" />
            <span className="flex-1">{tool.label}</span>
            <span className="text-xs text-muted-foreground">{tool.category}</span>
          </li>
        ))}
      </ul>
      {results.length === 0 && <p role="status" className="px-5 pb-4 text-sm text-muted-foreground">No tools found</p>}
    </Modal>
  )
}
