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
  /** Questions and answers shown on the page: adds FAQPage structured data. */
  faqs?: { q: string; a: string }[]
  /** Text for crawlers that do not run scripts, from the body builders below. Shown only without JavaScript. */
  body?: string
}

// Groups not listed are for developers.
const APP_CATEGORIES: Record<string, string> = {
  'PDF and documents': 'UtilitiesApplication',
  Images: 'MultimediaApplication',
  Text: 'UtilitiesApplication',
}

// "<" is escaped so that no text can close the script element early.
const ld = (data: object) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

function headTags({ title, description, url, imageUrl, appName, category = '', article, faqs }: PageMeta): string {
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
    tags.push(ld(data))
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
    tags.push(ld(data))
  }
  if (faqs?.length) {
    tags.push(ld({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    }))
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
  const root = '<div id="root"></div>'
  if (page.body && !template.includes(root)) throw new Error('index.html needs <div id="root"></div>')
  // Replacer functions: a "$" in the text must not be read as a replacement pattern.
  return template
    .replace(title, () => `<title>${escape(page.title)}</title>`)
    .replace(description, (_, open, close) => `${open}${escape(page.description)}${close}`)
    .replace('</head>', () => `${headTags(page)}  </head>`)
    .replace(root, () => (page.body ? `${root}\n    ${page.body}` : root))
}

/** Turns a path of the site into an address that works from the page, whatever the base path. */
export type Href = (path: string) => string

const link = (href: Href, label: string, path: string) => `<a href="${escape(href(path))}">${escape(label)}</a>`
const items = (tag: 'ul' | 'ol', list: string[]) => `<${tag}>${list.map((i) => `<li>${i}</li>`).join('')}</${tag}>`

/**
 * A page's text inside <noscript>: read by crawlers that run no scripts, never seen by people
 * whose browser runs the app, which replaces the empty page with its own.
 */
export function bodyHtml(title: string, description: string, sections: string[]): string {
  return `<noscript><main><h1>${escape(title)}</h1><p>${escape(description)}</p><p>SamaKit needs JavaScript to run. Turn it on to use this page.</p>${sections.join('')}</main></noscript>`
}

export interface ToolText {
  label: string
  about: string
  savesInput?: boolean
  steps: string[]
  faqs: { q: string; a: string }[]
  related: { label: string; path: string }[]
}

/** The same text ToolInfo shows under a tool. */
export function toolSections(tool: ToolText, href: Href): string[] {
  return [
    `<h2>About ${escape(tool.label)}</h2><p>${escape(tool.about)}</p><p>Your data is processed in your browser and is not uploaded.${tool.savesInput ? ' What you type is saved in this browser until you turn off “Saving inputs”.' : ''}</p>`,
    `<h2>How to use it</h2>${items('ol', tool.steps.map(escape))}`,
    questionsSection('Common questions', tool.faqs),
    `<h2>Related tools</h2>${items('ul', tool.related.map((r) => link(href, r.label, r.path)))}`,
  ]
}

/** A guide's text: `html` is its rendered Markdown, whose site links are pointed at `href`. */
export function guideSections(guide: { published: string; html: string; tools: { label: string; path: string }[] }, href: Href): string[] {
  const html = guide.html.replace(/ href="(\/(?!\/)[^"]*)"/g, (_, path) => ` href="${escape(href(path))}"`)
  return [
    `<p>Published <time datetime="${escape(guide.published)}">${escape(guide.published)}</time></p>`,
    html,
    `<h2>Tools in this guide</h2>${items('ul', guide.tools.map((t) => link(href, t.label, t.path)))}`,
  ]
}

/** Questions and their answers under a heading. */
export function questionsSection(heading: string, faqs: { q: string; a: string }[]): string {
  return `<h2>${escape(heading)}</h2>${faqs.map(({ q, a }) => `<h3>${escape(q)}</h3><p>${escape(a)}</p>`).join('')}`
}

/** A heading over a list of links, each with a line of description. */
export function linkListSection(heading: string, entries: { label: string; path: string; description: string }[], href: Href): string {
  return `<h2>${escape(heading)}</h2>${items('ul', entries.map((e) => `${link(href, e.label, e.path)}: ${escape(e.description)}`))}`
}

export function sitemapXml(urls: string[]): string {
  const entries = urls.map((url) => `  <url><loc>${escape(url)}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
}

export function robotsTxt(sitemapUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`
}
