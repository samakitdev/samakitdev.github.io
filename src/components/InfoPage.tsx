/** Layout for pages of text that are not tools. */
export default function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-2xl space-y-8 py-2 text-sm leading-6 sm:py-6 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_section]:space-y-3 [&_section]:text-muted-foreground [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {children}
    </article>
  )
}
