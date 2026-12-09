import MarkdownIt from 'markdown-it'

// html: false shows raw HTML as text, so the output is safe to put in the page.
const md = new MarkdownIt({ html: false, linkify: false })
// Guides have no pictures: nothing is fetched, and the image syntax stays as text.
md.disable('image')

// Links to the site keep a `data-to` address, so the page can open them without reloading.
md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  const token = tokens[idx]
  const href = String(token.attrGet('href') ?? '')
  if (href.startsWith('/') && !href.startsWith('//')) {
    token.attrSet('data-to', href)
  } else {
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener noreferrer')
  }
  return self.renderToken(tokens, idx, options)
}

export function renderGuide(source: string): string {
  return md.render(source)
}

/** The site addresses a guide links to, for checking they exist. */
export function guideLinks(source: string): string[] {
  const found: string[] = []
  const walk = (tokens: ReturnType<typeof md.parse>) => {
    for (const token of tokens) {
      const href = token.type === 'link_open' ? String(token.attrGet('href') ?? '') : ''
      if (href.startsWith('/') && !href.startsWith('//')) found.push(href)
      if (token.children) walk(token.children)
    }
  }
  walk(md.parse(source, {}))
  return found
}
