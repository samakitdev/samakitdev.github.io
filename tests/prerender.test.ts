import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bodyHtml, guideSections, pageHtml, sitemapXml, toolSections, type Href } from '@/utils/prerender'

const template = readFileSync('index.html', 'utf8')

describe('pageHtml', () => {
  it('sets the title, description and canonical link of the real index.html', () => {
    const html = pageHtml(template, { title: 'A & B', description: 'Say "$&" <now>', url: 'https://x.dev/a' })
    expect(html).toContain('<title>A &amp; B</title>')
    expect(html).toContain('content="Say &quot;$&amp;&quot; &lt;now&gt;"')
    expect(html).toContain('<link rel="canonical" href="https://x.dev/a" />')
  })
  it('adds no canonical link without a site address', () => {
    expect(pageHtml(template, { title: 't', description: 'd' })).not.toContain('canonical')
  })
  it('fails loudly if the template loses its tags', () => {
    expect(() => pageHtml('<html></html>', { title: 't', description: 'd' })).toThrow()
  })
})

describe('sharing tags', () => {
  const base = { title: 't', description: 'd </script>', url: 'https://x.dev/a', imageUrl: 'https://x.dev/og.png' }
  it('adds Open Graph and Twitter tags', () => {
    const html = pageHtml(template, base)
    expect(html).toContain('<meta property="og:image" content="https://x.dev/og.png" />')
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(html).not.toContain('ld+json')
  })
  it('adds structured data that stays valid JSON and cannot break out', () => {
    const html = pageHtml(template, { ...base, appName: 'A' })
    const json = html.match(/ld\+json">(.*?)<\/script>/)![1]
    expect(JSON.parse(json)).toMatchObject({ '@type': 'WebApplication', name: 'A', description: 'd </script>' })
  })
})

describe('article tags', () => {
  const base = { title: 't', description: 'd', url: 'https://x.dev/g' }
  it('adds Article structured data and an article type to a guide', () => {
    const html = pageHtml(template, { ...base, article: { headline: 'H </script>', datePublished: '2026-12-09' } })
    expect(html).toContain('<meta property="og:type" content="article" />')
    const json = html.match(/ld\+json">(.*?)<\/script>/)![1]
    expect(JSON.parse(json)).toMatchObject({ '@type': 'Article', headline: 'H </script>', datePublished: '2026-12-09' })
  })
  it('leaves other pages as websites', () => {
    expect(pageHtml(template, base)).toContain('content="website"')
  })
})

describe('sitemapXml', () => {
  it('lists every address', () => {
    expect(sitemapXml(['https://x.dev/a', 'https://x.dev/b']).match(/<loc>/g)).toHaveLength(2)
  })
})

describe('page text for crawlers without scripts', () => {
  const href: Href = (path) => `/base${path}`
  const tool = {
    label: 'Cropper <x>',
    about: 'Cut & keep.',
    savesInput: true,
    steps: ['Choose.', 'Crop.'],
    faqs: [{ q: 'Why?', a: 'Because "so".' }],
    related: [{ label: 'Resizer', path: '/image-resizer' }],
  }

  it('puts the text in a noscript element after the root, escaped', () => {
    const body = bodyHtml('Cropper <x>', 'Crops & more', toolSections(tool, href))
    const html = pageHtml(template, { title: 't', description: 'd', body })
    expect(html).toContain('<div id="root"></div>\n    <noscript><main><h1>Cropper &lt;x&gt;</h1>')
    expect(html).toContain('<li>Choose.</li>')
    expect(html).toContain('<h3>Why?</h3><p>Because &quot;so&quot;.</p>')
    expect(html).toContain('<a href="/base/image-resizer">Resizer</a>')
    expect(html).toContain('saved in this browser')
    expect(html).not.toContain('<x>')
  })
  it('adds nothing without a body', () => {
    expect(pageHtml(template, { title: 't', description: 'd' })).not.toContain('<noscript>')
  })
  it('points a guide’s links at the base path and keeps its text', () => {
    const [, text, tools] = guideSections({ published: '2026-12-09', html: '<p><a href="/a" data-to="/a">A</a> <a href="https://x.dev">X</a> <a href="//y.dev">Y</a></p>', tools: [{ label: 'T', path: '/t' }] }, href)
    expect(text).toContain('href="/base/a"')
    expect(text).toContain('href="https://x.dev"')
    expect(text).toContain('href="//y.dev"')
    expect(tools).toContain('href="/base/t"')
  })
  it('adds FAQPage structured data that stays valid JSON', () => {
    const html = pageHtml(template, { title: 't', description: 'd', faqs: [{ q: 'Q </script>', a: 'A' }] })
    const json = html.match(/ld\+json">(.*?)<\/script>/)![1]
    expect(JSON.parse(json)).toMatchObject({
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Q </script>', acceptedAnswer: { text: 'A' } }],
    })
  })
})
