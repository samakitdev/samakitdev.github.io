import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Search } from 'lucide-react'
import { guides } from '@/config/guides'
import { categories, featuredIds, tools, type ToolConfig } from '@/config/tools'
import { searchShortcut } from '@/lib/shortcut'
import { cn } from '@/lib/utils'
import type { RootState } from '@/store'
import { toolsById } from '@/utils/toolLists'
import { searchTools } from '@/utils/toolSearch'
import SponsorCards, { SideSponsors } from './SponsorCards'
import FooterLinks from './FooterLinks'

// Loaded after the tools, so its text does not slow the first screen.
const HomeFaq = lazy(() => import('./HomeFaq'))

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="border-b pb-2 text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  )
}

function ToolList({ tools }: { tools: ToolConfig[] }) {
  return (
    <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.id}>
          <Link to={tool.path} className="flex h-full gap-3 rounded-lg p-3 hover:bg-accent">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border">
              <tool.icon aria-hidden className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-medium">{tool.label}</span>
              <span className="line-clamp-2 text-sm text-muted-foreground">{tool.description}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Chips({ tools }: { tools: ToolConfig[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tools.map((tool) => (
        <li key={tool.id}>
          <Link to={tool.path} className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-accent">
            <tool.icon aria-hidden className="h-4 w-4" />
            {tool.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { recent, starred } = useSelector((state: RootState) => state.toolLists)
  const matches = searchTools(tools, query)

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setQuery('')
    if (e.key === 'Enter' && query.trim() && matches[0]) navigate(matches[0].path)
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-2 sm:py-6">
      <div className="flex items-start gap-8">
        <div className="min-w-0 flex-1 space-y-4">
          <h1 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">Free developer, PDF and image tools in your browser</h1>
          <p className="max-w-xl text-muted-foreground">
            Edit PDFs, resize images, format and compare JSON, convert between formats and generate keys.
            Your data is processed on your device and is not uploaded.
          </p>
          <div className="relative max-w-2xl">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Search tools"
              placeholder="Search tools"
              spellCheck={false}
              className="h-12 w-full rounded-xl border bg-background pl-11 pr-20 text-sm"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKey}
            />
            {!query && (
              <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 text-xs text-muted-foreground sm:block">
                {searchShortcut}
              </kbd>
            )}
          </div>
        </div>
        {!query.trim() && <SideSponsors className="hidden w-56 shrink-0 xl:block" />}
      </div>

      {/* Search results are one list, best match first, so Enter opens the first one. */}
      {query.trim() ? (
        matches.length ? <ToolList tools={matches} /> : <p role="status" className="text-sm text-muted-foreground">No tools found</p>
      ) : (
        <>
          <SponsorCards home />
          <SideSponsors className="xl:hidden" />
          {starred.length > 0 && <Section title="Starred"><Chips tools={toolsById(tools, starred)} /></Section>}
          {recent.length > 0 && <Section title="Recent"><Chips tools={toolsById(tools, recent)} /></Section>}

          <Section title="Start with">
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {toolsById(tools, featuredIds).map((tool, i) => (
                <li key={tool.id}>
                  <Link
                    to={tool.path}
                    className={cn(
                      'flex h-28 flex-col justify-between rounded-xl border p-4 transition-colors',
                      i === 0 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'hover:bg-accent'
                    )}
                  >
                    <tool.icon aria-hidden className="h-5 w-5" />
                    <span className="text-sm font-medium">{tool.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>

          {categories.map((category) => (
            <Section key={category} title={category}>
              <ToolList tools={tools.filter((t) => t.category === category)} />
            </Section>
          ))}

          {guides.length > 0 && (
            <Section title="Guides">
              <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
                {guides.map((guide) => (
                  <li key={guide.id}>
                    <Link to={guide.path} className="block h-full rounded-lg p-3 hover:bg-accent">
                      <span className="block text-sm font-medium">{guide.label}</span>
                      <span className="line-clamp-2 text-sm text-muted-foreground">{guide.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Common questions">
            <Suspense fallback={null}>
              <HomeFaq />
            </Suspense>
          </Section>
        </>
      )}

      <FooterLinks className="pt-4" />
    </div>
  )
}
