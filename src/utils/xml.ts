interface XmlNode {
  type: 'element' | 'text' | 'other'
  /** Start tag for an element, otherwise the whole piece. */
  open: string
  close: string
  children: XmlNode[]
}

// Comments, CDATA, processing instructions and doctypes are kept whole; quoted attributes may hold ">".
const TOKEN =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE(?:[^[>]|\[[\s\S]*?\])*>|<\/?[^\s<>/!?](?:[^<>"']|"[^"]*"|'[^']*')*>|[^<]+|</gi

function parse(xml: string): XmlNode[] {
  const root: XmlNode = { type: 'element', open: '', close: '', children: [] }
  const stack = [root]
  const names: string[] = []

  for (const [piece] of xml.matchAll(TOKEN)) {
    const parent = stack[stack.length - 1]
    if (piece === '<') throw new Error('A "<" does not start a valid tag. Write it as &lt; in text.')
    if (piece.startsWith('</')) {
      const name = piece.slice(2, -1).trim()
      const open = names.pop()
      if (name !== open) {
        throw new Error(open ? `</${name}> does not match <${open}>.` : `</${name}> has no opening tag.`)
      }
      stack.pop()!.close = piece
    } else if (piece.startsWith('<') && !'!?'.includes(piece[1])) {
      const node: XmlNode = { type: 'element', open: piece, close: '', children: [] }
      parent.children.push(node)
      if (!piece.endsWith('/>')) {
        stack.push(node)
        names.push(/^<([^\s/>]+)/.exec(piece)![1])
      }
    } else {
      const type = piece.startsWith('<!--') || piece.startsWith('<?') || /^<!doctype/i.test(piece) ? 'other' : 'text'
      parent.children.push({ type, open: piece, close: '', children: [] })
    }
  }

  if (names.length) throw new Error(`<${names[names.length - 1]}> is not closed.`)
  const elements = root.children.filter((n) => n.type === 'element').length
  if (elements !== 1) throw new Error(elements ? 'A document can have only one root element.' : 'There is no element.')
  if (root.children.some((n) => n.type === 'text' && n.open.trim())) {
    throw new Error('There is text outside the root element.')
  }
  return root.children.filter((n) => n.type !== 'text')
}

const verbatim = (node: XmlNode): string => node.open + node.children.map(verbatim).join('') + node.close

/** Where whitespace can matter: text content, or an element that asks for it to be kept. */
function keepAsIs(node: XmlNode): boolean {
  return (
    node.children.every((c) => c.type === 'text') ||
    node.children.some((c) => c.type === 'text' && c.open.trim() !== '') ||
    /\sxml:space\s*=\s*["']preserve["']/.test(node.open)
  )
}

const significant = (node: XmlNode) => node.children.filter((c) => c.type !== 'text')

export function formatXml(xml: string, indent = 2): string {
  const lines: string[] = []
  const walk = (node: XmlNode, depth: number) => {
    const pad = ' '.repeat(depth * indent)
    if (node.type !== 'element' || keepAsIs(node)) lines.push(pad + verbatim(node))
    else {
      lines.push(pad + node.open)
      significant(node).forEach((child) => walk(child, depth + 1))
      lines.push(pad + node.close)
    }
  }
  parse(xml).forEach((node) => walk(node, 0))
  return lines.join('\n')
}

export function minifyXml(xml: string): string {
  const pack = (node: XmlNode): string =>
    node.type !== 'element' || keepAsIs(node) ? verbatim(node) : node.open + significant(node).map(pack).join('') + node.close
  return parse(xml).map(pack).join('')
}
