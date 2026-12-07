import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { categories, tools } from '@/config/tools'
import { toolQuestions } from '@/config/toolQuestions'

// Keep these true to the app, and in step with the privacy policy.
const faqs: { q: string; a: React.ReactNode }[] = [
  {
    q: 'Is SamaKit free?',
    a: `Yes. All ${tools.length} tools are free to use, and there is no account to create.`,
  },
  {
    q: 'Are my files uploaded?',
    a: 'No. The files you open and the text you type are processed in your browser, on your own device.',
  },
  {
    q: 'Do the PDF tools add a watermark?',
    a: 'No. SamaKit puts no watermark of its own on your files. The Watermark PDF tool adds only the one you ask for.',
  },
  {
    q: 'Is there a file size limit?',
    a: 'There is no upload limit, because nothing is uploaded. Very large files depend on your device’s memory, and a few tools set their own limit and tell you when you reach it.',
  },
  {
    q: 'What does SamaKit save in my browser?',
    a: (
      <>
        Your settings, starred and recent tools, and what you type into a few tools. You can turn off “Saving
        inputs” at the top of any page. The <Link to="/privacy-policy" className="underline underline-offset-4">privacy policy</Link> has
        the details.
      </>
    ),
  },
  {
    q: 'Does it work on a phone?',
    a: 'Yes. It runs in a mobile browser, with the tools in a slide-out menu. Large files can be slow on a phone.',
  },
]

function Question({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <h3>{q}</h3>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="max-w-2xl pb-3 text-sm text-muted-foreground">{children}</div>
    </details>
  )
}

export default function HomeFaq() {
  return (
    <div className="space-y-6">
      <div className="divide-y">
        {faqs.map(({ q, a }) => <Question key={q} q={q}>{a}</Question>)}
      </div>

      {/* One question per tool, by category, so the page is not one very long list. */}
      {categories.map((category) => (
        <div key={category}>
          <p className="border-b pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{category}</p>
          <div className="divide-y">
            {tools.filter((t) => t.category === category).map((tool) => (
              <Question key={tool.id} q={toolQuestions[tool.id].q}>
                <p>{toolQuestions[tool.id].a}</p>
                <Link to={tool.path} className="mt-1 inline-block text-foreground underline underline-offset-4">
                  Open {tool.label}
                </Link>
              </Question>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
