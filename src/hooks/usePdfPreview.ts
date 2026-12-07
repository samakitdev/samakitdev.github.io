import { useEffect, useState } from 'react'
import { openPdf } from '@/lib/pdfRender'

type Build = () => Promise<Uint8Array>

/**
 * Builds the edited file shortly after the options settle and draws one of its pages, so the
 * preview and the download are the same bytes. `build` must be memoised.
 */
export function usePdfPreview(build: Build | null, page: number) {
  const [built, setBuilt] = useState<{ build: Build; bytes?: Uint8Array; error?: string } | null>(null)
  const [image, setImage] = useState<{ url: string; pageCount: number } | null>(null)

  useEffect(() => {
    if (!build) return
    let stale = false
    const timer = window.setTimeout(() => {
      build().then(
        (bytes) => !stale && setBuilt({ build, bytes }),
        (e: Error) => !stale && setBuilt({ build, error: e.message }),
      )
    }, 300)
    return () => {
      stale = true
      window.clearTimeout(timer)
    }
  }, [build])

  const bytes = build ? built?.bytes : undefined
  useEffect(() => {
    if (!bytes) return
    let stale = false
    void (async () => {
      const pdf = await openPdf('Preview', bytes)
      try {
        const url = (await pdf.render(Math.min(page, pdf.pageCount - 1), 1.5)).toDataURL()
        if (!stale) setImage({ url, pageCount: pdf.pageCount })
      } finally {
        pdf.close()
      }
    })().catch(() => !stale && setImage(null))
    return () => {
      stale = true
    }
  }, [bytes, page])

  const current = build !== null && built?.build === build
  return {
    image: build ? image : null,
    /** The finished file, once it matches the latest options. */
    bytes: current ? built.bytes : undefined,
    error: current ? built.error : undefined,
  }
}
