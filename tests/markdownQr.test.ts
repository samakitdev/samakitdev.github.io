import { describe, expect, it } from 'vitest'
import { markdownDocument, renderMarkdown } from '@/utils/markdown'
import { qrSvg } from '@/utils/qr'

describe('renderMarkdown', () => {
  it('renders headings and tables', () => {
    expect(renderMarkdown('# Title')).toContain('<h1>Title</h1>')
    expect(renderMarkdown('| a |\n|---|\n| 1 |')).toContain('<table>')
  })

  it('shows raw HTML as text and refuses script links', () => {
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).not.toContain('<img')
    expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('href')
  })

  it('opens links in a new tab', () => {
    expect(renderMarkdown('[x](https://example.com)')).toContain('target="_blank" rel="noopener noreferrer"')
  })

  it('does not load remote images, but shows embedded ones', () => {
    const remote = renderMarkdown('![a <b>](https://example.com/x.png)')
    expect(remote).not.toContain('<img')
    expect(remote).toContain('Image not loaded: a &lt;b&gt;')
    expect(renderMarkdown('![x](relative.png)')).not.toContain('<img')
    expect(renderMarkdown('![x](data:image/png;base64,AAAA)')).toContain('<img src="data:image/png')
  })

  it('keeps image addresses in the downloaded file and escapes its title', () => {
    const file = markdownDocument('![x](https://example.com/x.png)', '<t>')
    expect(file).toContain('<img src="https://example.com/x.png"')
    expect(file).toContain('<title>&lt;t&gt;</title>')
  })
})

describe('qrSvg', () => {
  it('makes an SVG, including for non-Latin text', async () => {
    expect(await qrSvg('héllo 👋', 'M')).toContain('<svg')
  })

  it('explains when the text is too long', async () => {
    await expect(qrSvg('a'.repeat(3000), 'H')).rejects.toThrow('Too much text')
  })
})
