import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pageHtml, sitemapXml } from '@/utils/prerender'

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
