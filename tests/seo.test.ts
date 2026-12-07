import { describe, expect, it } from 'vitest'
import { toolContent } from '@/config/toolContent'
import { toolQuestions } from '@/config/toolQuestions'
import { homePage, infoPages, tools } from '@/config/tools'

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

describe('information pages', () => {
  const pages = [...infoPages, ...tools]

  it.each(infoPages)('$path has a title and description of a usable length', ({ seoTitle, description }) => {
    expect(seoTitle.length).toBeGreaterThanOrEqual(10)
    expect(seoTitle.length).toBeLessThanOrEqual(60)
    expect(description.length).toBeGreaterThanOrEqual(50)
    expect(description.length).toBeLessThanOrEqual(160)
  })

  it.each(['seoTitle', 'description', 'path'] as const)('every %s is unique across pages', (field) => {
    expect(new Set(pages.map((p) => p[field])).size).toBe(pages.length)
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

  it('gives the home page one question for every tool, each different', () => {
    expect(Object.keys(toolQuestions).sort()).toEqual(tools.map((t) => t.id).sort())
    expect(new Set(Object.values(toolQuestions).map(({ q }) => q)).size).toBe(tools.length)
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
