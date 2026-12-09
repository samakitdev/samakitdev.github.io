const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export interface PageMeta {
  title: string
  description: string
  /** Public address of the page. Without it there is no canonical link, og:url or image. */
  url?: string
  imageUrl?: string
  /** Name of the tool, on pages that are one: adds WebApplication structured data. */
  appName?: string
  /** The tool's group in the registry. */
  category?: string
  /** Set on a guide: adds Article structured data. */
  article?: { headline: string; datePublished: string }
}

// Groups not listed are for developers.
const APP_CATEGORIES: Record<string, string> = {
  'PDF and documents': 'UtilitiesApplication',
  Images: 'MultimediaApplication',
  Text: 'UtilitiesApplication',
}

function headTags({ title, description, url, imageUrl, appName, category = '', article }: PageMeta): string {
  const meta = (attr: 'name' | 'property', key: string, value: string) =>
    `<meta ${attr}="${key}" content="${escape(value)}" />`
  const tags = [
    meta('property', 'og:type', article ? 'article' : 'website'),
    meta('property', 'og:site_name', 'SamaKit'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('name', 'twitter:card', imageUrl ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
  ]
  if (url) tags.push(`<link rel="canonical" href="${escape(url)}" />`, meta('property', 'og:url', url))
  if (imageUrl) tags.push(meta('property', 'og:image', imageUrl), meta('name', 'twitter:image', imageUrl))
  if (appName) {
    const data = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: appName,
      description,
      ...(url && { url }),
      applicationCategory: APP_CATEGORIES[category] ?? 'DeveloperApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
    }
    // "<" is escaped so that no text can close the script element early.
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`)
  }
  if (article) {
    const data = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.headline,
      description,
      datePublished: article.datePublished,
      ...(url && { mainEntityOfPage: url }),
      ...(imageUrl && { image: imageUrl }),
      author: { '@type': 'Organization', name: 'SamaKit' },
      publisher: { '@type': 'Organization', name: 'SamaKit' },
    }
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`)
  }
  return tags.map((tag) => `    ${tag}\n`).join('')
}

/** The built index.html with one page's own title, description and sharing tags. */
export function pageHtml(template: string, page: PageMeta): string {
  const title = /<title>.*?<\/title>/
  const description = /(<meta name="description" content=")[^"]*(")/
  if (!title.test(template) || !description.test(template)) {
    throw new Error('index.html needs a <title> and a <meta name="description">')
  }
  // Replacer functions: a "$" in the text must not be read as a replacement pattern.
  return template
    .replace(title, () => `<title>${escape(page.title)}</title>`)
    .replace(description, (_, open, close) => `${open}${escape(page.description)}${close}`)
    .replace('</head>', () => `${headTags(page)}  </head>`)
}

export function sitemapXml(urls: string[]): string {
  const entries = urls.map((url) => `  <url><loc>${escape(url)}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
}

export function robotsTxt(sitemapUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`
}
