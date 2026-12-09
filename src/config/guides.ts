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
  {
    id: 'fill-and-sign-pdf',
    seoTitle: 'How to Fill In and Sign a PDF Without Printing',
    description:
      'Fill in a PDF form, add your signature and lock the file with a password before you send it. It all happens in your browser, with no upload.',
    label: 'How to fill in and sign a PDF without printing',
    path: '/fill-and-sign-pdf',
    published: '2026-12-09',
    toolIds: ['pdf-fill', 'pdf-sign', 'pdf-lock'],
  },
  {
    id: 'photos-to-one-pdf',
    seoTitle: 'How to Turn Photos or Scans into One PDF',
    description:
      'Put photos, screenshots or scanned pages into a single PDF in the order you choose, and join it to other PDFs. Nothing is uploaded.',
    label: 'How to turn photos or scans into one PDF',
    path: '/photos-to-one-pdf',
    published: '2026-12-09',
    toolIds: ['heic-to-jpg', 'image-resizer', 'images-to-pdf', 'pdf-merge'],
  },
  {
    id: 'compare-two-json-files',
    seoTitle: 'How to Compare Two JSON Files and Find the Changes',
    description:
      'Check that two JSON files are valid, then see which values were added, removed or changed, ignoring formatting, key order and noisy fields.',
    label: 'How to compare two JSON files and find the changes',
    path: '/compare-two-json-files',
    published: '2026-12-09',
    toolIds: ['parser', 'diff'],
  },
]
