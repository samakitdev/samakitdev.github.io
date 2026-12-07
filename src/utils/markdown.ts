import MarkdownIt from 'markdown-it'

// html: false shows raw HTML as text, so the output is safe to put in the page.
const md = new MarkdownIt({ html: false, linkify: true })

// Only embedded images are shown: fetching a remote one would be a network request.
const renderImage = md.renderer.rules.image!
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  if (String(token.attrGet('src')).startsWith('data:')) return renderImage(tokens, idx, options, env, self)
  const alt = self.renderInlineAsText(token.children ?? [], options, env)
  return `<span class="blocked-image">[Image not loaded${alt ? `: ${md.utils.escapeHtml(alt)}` : ''}]</span>`
}

md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  tokens[idx].attrSet('target', '_blank')
  tokens[idx].attrSet('rel', 'noopener noreferrer')
  return self.renderToken(tokens, idx, options)
}

export function renderMarkdown(source: string): string {
  return md.render(source)
}

/** A complete HTML file for downloading. Images keep their addresses here. */
export function markdownDocument(source: string, title: string): string {
  const body = new MarkdownIt({ html: false, linkify: true }).render(source)
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${md.utils.escapeHtml(title)}</title>
</head>
<body>
${body}</body>
</html>
`
}
