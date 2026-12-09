import { Link } from 'react-router-dom'
import { guides } from '@/config/guides'
import { toolContent } from '@/config/toolContent'
import { tools } from '@/config/tools'
import SponsorCards from './SponsorCards'

/** The explanation under a tool: what it does, how to use it, questions and related tools. */
export default function ToolInfo({ id }: { id: string }) {
  const tool = tools.find((t) => t.id === id)
  const content = toolContent[id]
  if (!tool || !content || content.hideInfo) return null
  const relatedGuides = guides.filter((g) => g.toolIds.includes(id))

  return (
    <section aria-labelledby="about-tool" className="mt-3 shrink-0 border-t pt-3 text-sm">
      <div className="max-w-3xl space-y-6">
        <div className="space-y-2">
          <h2 id="about-tool" className="text-lg font-semibold">About {tool.label}</h2>
          <p className="text-muted-foreground">{content.about}</p>
          <p className="text-muted-foreground">
            Your data is processed in your browser and is not uploaded.
            {content.savesInput && ' What you type is saved in this browser until you turn off “Saving inputs”.'}
          </p>
        </div>

        <SponsorCards />

        <div className="space-y-2">
          <h3 className="font-medium">How to use it</h3>
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            {content.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </div>

        <div className="space-y-3">
          <h3 className="font-medium">Common questions</h3>
          {content.faqs.map(({ q, a }) => (
            <div key={q}>
              <h4 className="font-medium">{q}</h4>
              <p className="text-muted-foreground">{a}</p>
            </div>
          ))}
        </div>

        <nav aria-label="Related tools" className="space-y-2">
          <h3 className="font-medium">Related tools</h3>
          <ul className="flex flex-wrap gap-2">
            {tools.filter((t) => content.related.includes(t.id)).map((t) => (
              <li key={t.id}>
                <Link to={t.path} className="flex items-center gap-2 rounded-md border px-3 py-1.5 hover:bg-accent">
                  <t.icon aria-hidden className="h-4 w-4" />
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {relatedGuides.length > 0 && (
          <nav aria-label="Guides" className="space-y-2">
            <h3 className="font-medium">Guides</h3>
            <ul className="list-disc space-y-1 pl-5">
              {relatedGuides.map((g) => (
                <li key={g.id}><Link to={g.path} className="underline underline-offset-4">{g.label}</Link></li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  )
}
