/**
 * The text of each guide is a Markdown file in `src/content/guides/`, named after the guide's id.
 * Each file is its own chunk, loaded only when that guide is opened.
 */
const files = import.meta.glob<string>('/src/content/guides/*.md', { query: '?raw', import: 'default' })

export const guideLoaders: Record<string, () => Promise<string>> = Object.fromEntries(
  Object.entries(files).map(([file, load]) => [file.replace(/^.*\/|\.md$/g, ''), load]),
)
