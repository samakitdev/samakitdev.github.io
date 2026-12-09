import { describe, expect, it } from 'vitest'
import { guideLinks, renderGuide } from '@/utils/guideMarkdown'

describe('renderGuide', () => {
  it('marks links to the site and opens outside links in a new tab', () => {
    const html = renderGuide('[a](/one) and [b](https://x.dev)')
    expect(html).toContain('<a href="/one" data-to="/one">a</a>')
    expect(html).toContain('href="https://x.dev" target="_blank" rel="noopener noreferrer"')
  })
  it('shows raw HTML and images as text', () => {
    const html = renderGuide('<script>x</script> ![pic](https://x.dev/a.png)')
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
  })
})

describe('guideLinks', () => {
  it('lists links to the site only', () => {
    expect(guideLinks('[a](/one), [b](https://x.dev) and **[c](/two)**')).toEqual(['/one', '/two'])
  })
})
