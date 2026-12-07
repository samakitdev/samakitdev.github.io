import type { ReactNode, Ref } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './ui/button'

/** One page with a pager. Children are laid over the page and can be placed by percentage. */
export default function PagePreview({ url, page, pageCount, onPage, pageRef, className, onPageClick, children }: {
  url?: string
  page: number
  pageCount: number
  onPage: (page: number) => void
  pageRef?: Ref<HTMLDivElement>
  className?: string
  onPageClick?: (e: React.MouseEvent) => void
  children?: ReactNode
}) {
  return (
    <div className={cn('flex min-h-0 flex-col items-center gap-2', className)}>
      {pageCount > 1 && (
        <div className="flex shrink-0 items-center gap-2 text-sm">
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Previous page" disabled={page <= 0} onClick={() => onPage(page - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          Page {page + 1} of {pageCount}
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Next page" disabled={page >= pageCount - 1} onClick={() => onPage(page + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
      <div className="w-full flex-1 min-h-0 overflow-auto rounded-md border bg-muted/30 p-3">
        {url ? (
          <div ref={pageRef} className="relative mx-auto w-full max-w-xl overflow-hidden bg-white shadow" onClick={onPageClick}>
            <img src={url} alt={`Page ${page + 1}`} className="block w-full select-none" draggable={false} />
            {children}
          </div>
        ) : (
          <p className="flex h-full min-h-40 items-center justify-center text-sm text-muted-foreground">The page preview appears here</p>
        )}
      </div>
    </div>
  )
}
