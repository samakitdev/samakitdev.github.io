import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { categories, tools, type ToolConfig } from '@/config/tools'
import { searchTools } from '@/utils/toolSearch'

function ToolCards({ tools }: { tools: ToolConfig[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.id}>
          <Link to={tool.path} className="flex h-full gap-3 rounded-lg border p-4 hover:bg-accent">
            <tool.icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              <span className="block text-sm font-medium">{tool.label}</span>
              <span className="block text-sm text-muted-foreground">{tool.description}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const matches = searchTools(tools, query)

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setQuery('')
    if (e.key === 'Enter' && query.trim() && matches[0]) navigate(matches[0].path)
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">SamaKit: developer tools in your browser</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Format and compare JSON, convert between formats, and work with hashes, keys and signatures.
          Your data is processed in your browser and is not uploaded.
        </p>
      </div>
      <input
        type="search"
        aria-label="Search tools"
        placeholder="Search tools"
        spellCheck={false}
        className="h-10 w-full max-w-md rounded-md border bg-background px-3 text-sm"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onSearchKey}
      />
      {matches.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">No tools found</p>
      )}
      {/* Search results are one list, best match first, so Enter opens the first card. */}
      {query.trim() ? (
        <ToolCards tools={matches} />
      ) : (
        categories.map((category) => (
          <section key={category} className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight">{category}</h2>
            <ToolCards tools={tools.filter((t) => t.category === category)} />
          </section>
        ))
      )}
    </div>
  )
}
