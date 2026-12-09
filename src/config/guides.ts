/** A written guide: a how-to page that links to the tools it uses. Its text is in `guideContent.ts`. */
export interface GuideConfig {
  id: string
  /** Browser tab and search result title, without the app name. 60 characters at most. */
  seoTitle: string
  /** Meta description: what the guide covers, in 50 to 160 characters. */
  description: string
  /** The guide's name, shown as its only h1 and in lists. */
  label: string
  /** Public address: descriptive and hyphenated, one level deep like the tools. */
  path: string
  /** Day it was first published, as YYYY-MM-DD. */
  published: string
  /** Ids of the tools the guide uses. Each of them links back to the guide. */
  toolIds: string[]
}

export const guides: GuideConfig[] = [
  {
    id: 'shrink-photo-for-email',
    seoTitle: 'How to Make a Photo Small Enough to Email',
    description:
      'Shrink a photo that is too big to email: convert HEIC, crop, resize and lower the quality in your browser, with no upload.',
    label: 'How to make a photo small enough to email',
    path: '/shrink-photo-for-email',
    published: '2026-12-09',
    toolIds: ['heic-to-jpg', 'image-cropper', 'image-resizer'],
  },
]
