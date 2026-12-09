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
  const { pageHtml, sitemapXml, robotsTxt } = await vite.ssrLoadModule('/src/utils/prerender.ts')
  const template = await readFile(path.join(outDir, 'index.html'), 'utf8')
  const urls = []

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
