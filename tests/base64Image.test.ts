import { describe, expect, it } from 'vitest'
import { base64Snippets, parseImageBase64 } from '@/utils/base64Image'

const png = 'iVBORw0KGgoAAAANSUhEUg=='

describe('parseImageBase64', () => {
  it.each([
    png,
    `data:image/png;base64,${png}`,
    `"data:image/png;base64,${png}"`,
    `<img src="data:image/png;base64,${png}" alt="">`,
    `background-image: url("data:image/png;base64,${png}");`,
    `${png.slice(0, 8)}\n${png.slice(8)}`,
  ])('reads %s', (input) => {
    expect(parseImageBase64(input)).toEqual({ dataUrl: `data:image/png;base64,${png}`, mime: 'image/png', bytes: 16 })
  })

  it.each(['', 'hello', 'data:text/html;base64,PGI+', 'iVBORw0KGgo***'])('rejects %j', (input) => {
    expect(parseImageBase64(input)).toBeNull()
  })
})

it('writes the snippets', () => {
  const [url, raw] = base64Snippets('data:image/png;base64,AAAA')
  expect(url.value).toBe('data:image/png;base64,AAAA')
  expect(raw.value).toBe('AAAA')
})
