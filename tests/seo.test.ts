import { describe, expect, it } from 'vitest'
import { toolContent } from '@/config/toolContent'
import { homePage, tools } from '@/config/tools'

describe('page metadata', () => {
  it.each(tools)('$id has a title and description of a usable length', ({ seoTitle, description }) => {
    expect(seoTitle.length).toBeGreaterThanOrEqual(10)
    expect(seoTitle.length).toBeLessThanOrEqual(60)
    expect(description.length).toBeGreaterThanOrEqual(50)
    expect(description.length).toBeLessThanOrEqual(160)
  })

  it.each(['seoTitle', 'description', 'path'] as const)('every %s is unique', (field) => {
    expect(new Set(tools.map((t) => t[field])).size).toBe(tools.length)
  })
})

describe('page content', () => {
  it('has a usable home page title and description', () => {
    expect(homePage.seoTitle.length).toBeLessThanOrEqual(60)
    expect(homePage.description.length).toBeGreaterThanOrEqual(50)
    expect(homePage.description.length).toBeLessThanOrEqual(160)
  })

  it('belongs to a tool, and every tool has some', () => {
    expect(Object.keys(toolContent).sort()).toEqual(tools.map((t) => t.id).sort())
  })

  it.each(tools)('$id explains itself and links both ways', ({ id }) => {
    const { about, steps, faqs, related } = toolContent[id]
    expect(about.length).toBeGreaterThan(40)
    expect(steps.length).toBeGreaterThanOrEqual(2)
    expect(faqs.length).toBeGreaterThanOrEqual(2)
    expect(faqs.length).toBeLessThanOrEqual(3)
    expect(related.length).toBeGreaterThan(0)
    for (const other of related) expect(toolContent[other].related).toContain(id)
  })
})
