// Runs after `vite build`: writes one HTML file per page, so each address answers with
// HTTP 200 and its own metadata. With SITE_URL set (the public address of the site) it also
// writes canonical links, sitemap.xml and robots.txt.
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'vite'

const outDir = path.resolve(process.env.OUT_DIR || 'dist')
const siteUrl = process.env.SITE_URL?.replace(/\/+$/, '')

// Vite loads the TypeScript registry, so there is only one list of pages.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})

try {
  const { homePage, infoPages, tools } = await vite.ssrLoadModule('/src/config/tools.ts')
  const { guides } = await vite.ssrLoadModule('/src/config/guides.ts')
  const { guideLoaders } = await vite.ssrLoadModule('/src/config/guideContent.ts')
  const { renderGuide } = await vite.ssrLoadModule('/src/utils/guideMarkdown.ts')
  const { toolContent } = await vite.ssrLoadModule('/src/config/toolContent.ts')
  const { toolQuestions } = await vite.ssrLoadModule('/src/config/toolQuestions.ts')
  const { categories } = await vite.ssrLoadModule('/src/config/tools.ts')
  const { bodyHtml, guideSections, linkListSection, questionsSection, toolSections } = await vite.ssrLoadModule('/src/utils/prerender.ts')
  const { pageHtml, sitemapXml, robotsTxt } = await vite.ssrLoadModule('/src/utils/prerender.ts')
  const template = await readFile(path.join(outDir, 'index.html'), 'utf8')
  const urls = []
  // The base path the site was built for, read from the built page, so links work with or without one.
  const base = template.match(/(?:src|href)="([^"]*?)assets\//)?.[1] ?? '/'
  const href = (p) => `${base}${p.slice(1)}`
  const toolsById = new Map(tools.map((t) => [t.id, t]))
  const linkTo = (t) => ({ label: t.label, path: t.path })

  // The text of a page, for crawlers that run no scripts. Pages with no text of their own have none.
  async function bodyFor(page) {
    const title = page.label ?? page.seoTitle
    if (tools.includes(page)) {
      const content = toolContent[page.id]
      if (content.hideInfo) return {}
      const faqs = content.faqs
      const related = content.related.map((id) => linkTo(toolsById.get(id)))
      return { faqs, body: bodyHtml(title, page.description, toolSections({ ...content, label: page.label, related }, href)) }
    }
    if (guides.includes(page)) {
      const html = renderGuide(await guideLoaders[page.id]())
      const used = page.toolIds.map((id) => linkTo(toolsById.get(id)))
      return { body: bodyHtml(title, page.description, guideSections({ published: page.published, html, tools: used }, href)) }
    }
    if (page === homePage) {
      const sections = [
        ...categories.map((c) => linkListSection(c, tools.filter((t) => t.category === c), href)),
        questionsSection('Common questions', tools.map((t) => toolQuestions[t.id])),
      ]
      return { body: bodyHtml('Free developer, PDF and image tools in your browser', page.description, sections) }
    }
    if (page.path === '/guides') {
      return { body: bodyHtml(title, page.description, [linkListSection('Guides', guides, href)]) }
    }
    return {}
  }

  // The untouched template answers addresses that have no page of their own. It is written
  // first because index.html is about to become the home page.
  await writeFile(path.join(outDir, '404.html'), template)

  for (const page of [homePage, ...infoPages, ...tools, ...guides]) {
    const url = siteUrl && `${siteUrl}${page.path}`
    if (url) urls.push(url)
    const html = pageHtml(template, {
      title: `${page.seoTitle} | SamaKit`,
      description: page.description,
      url,
      imageUrl: siteUrl && `${siteUrl}/og-image.png`,
      appName: tools.includes(page) ? page.label : undefined,
      category: page.category,
      ...(await bodyFor(page)),
      article: guides.includes(page) ? { headline: page.label, datePublished: page.published } : undefined,
    })
    const file = page.path === '/' ? 'index.html' : `${page.path.slice(1)}.html`
    await writeFile(path.join(outDir, file), html)
  }

  if (siteUrl) {
    await writeFile(path.join(outDir, 'sitemap.xml'), sitemapXml(urls))
    await writeFile(path.join(outDir, 'robots.txt'), robotsTxt(`${siteUrl}/sitemap.xml`))
  }
  console.log(`prerender: home, ${infoPages.length} information pages, ${tools.length} tool pages, ${guides.length} guides${siteUrl ? `, sitemap for ${siteUrl}` : ' (no SITE_URL, so no sitemap)'}`)
} finally {
  await vite.close()
}
