const BLOCK = new Set([
  'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DIV', 'DL', 'DT', 'DD', 'FIGURE', 'FOOTER', 'FORM',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HEADER', 'HR', 'LI', 'MAIN', 'NAV', 'OL', 'P', 'PRE',
  'SECTION', 'TABLE', 'TR', 'UL',
])
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'])

/** Visible text of an HTML document. DOMParser does not run scripts or load resources. */
export function htmlToText(html: string): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  let out = ''
  const newline = () => { if (out && !out.endsWith('\n')) out += '\n' }

  const walk = (node: Node, pre: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      let text = node.textContent ?? ''
      if (!pre) {
        text = text.replace(/\s+/g, ' ')
        if (!out || /\s$/.test(out)) text = text.replace(/^ /, '')
      }
      out += text
      return
    }
    if (!(node instanceof Element) || SKIP.has(node.tagName)) return
    if (node.tagName === 'BR') { out += '\n'; return }
    const block = BLOCK.has(node.tagName)
    if (block) newline()
    node.childNodes.forEach((child) => walk(child, pre || node.tagName === 'PRE'))
    if (node.tagName === 'TD' || node.tagName === 'TH') out += '\t'
    if (block) newline()
  }

  body.childNodes.forEach((child) => walk(child, false))
  return out.trim()
}
