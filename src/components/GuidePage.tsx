import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { guideLoaders } from '@/config/guideContent'
import { guides } from '@/config/guides'
import { tools } from '@/config/tools'
import { renderGuide } from '@/utils/guideMarkdown'
import InfoPage from './InfoPage'

/** One guide: its entry in `guides.ts` for the title and tools, its Markdown file for the text. */
export default function GuidePage({ id }: { id: string }) {
  const guide = guides.find((g) => g.id === id)
  const [html, setHtml] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let current = true
    guideLoaders[id]?.().then((source) => current && setHtml(renderGuide(source)))
    return () => {
      current = false
    }
  }, [id])

  if (!guide) return null
  const used = tools.filter((t) => guide.toolIds.includes(t.id))

  // Links to the site open without reloading; modified clicks keep their usual meaning.
  const open = (e: React.MouseEvent) => {
    const to = (e.target as HTMLElement).closest('a')?.dataset.to
    if (!to || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }

  return (
    <InfoPage title={guide.label}>
      <p className="-mt-6 text-xs text-muted-foreground">
        Published <time dateTime={guide.published}>{guide.published}</time>
      </p>
      {/* The text comes from our own Markdown files, rendered with raw HTML switched off. */}
      <div
        className="text-muted-foreground [&_h2]:mb-3 [&_h2]:mt-8 [&_p]:my-3 [&_strong]:text-foreground"
        onClick={open}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <nav aria-label="Tools used in this guide" className="space-y-3">
        <h2>Tools in this guide</h2>
        <ul className="!list-none !pl-0 flex flex-wrap gap-2">
          {used.map((t) => (
            <li key={t.id}>
              <Link to={t.path} className="flex items-center gap-2 rounded-md border px-3 py-1.5 no-underline hover:bg-accent">
                <t.icon aria-hidden className="h-4 w-4" />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </InfoPage>
  )
}
