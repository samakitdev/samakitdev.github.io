import { Plus } from 'lucide-react'
import { SPONSOR_CONTACT_URL, SPONSORS_ENABLED, sideSponsors, sponsors, type Sponsor } from '@/config/sponsors'
import { cn } from '@/lib/utils'
import { activeSponsors, MAX_SPONSOR_CARDS } from '@/utils/sponsors'

interface BlockProps {
  title: string
  list: Sponsor[]
  emptyLabel?: string // set it to show the unsold places as links for would-be sponsors
  compact?: boolean
  className?: string
  listClassName: string
}

/** A heading and up to four cards. Renders nothing when there is nothing to show. */
function SponsorBlock({ title, list, emptyLabel, compact, className, listClassName }: BlockProps) {
  if (!SPONSORS_ENABLED) return null
  const shown = activeSponsors(list, new Date())
  const empty = emptyLabel ? MAX_SPONSOR_CARDS - shown.length : 0
  if (shown.length === 0 && empty === 0) return null
  const height = compact ? 'min-h-11 py-1.5' : 'min-h-14 py-2'

  return (
    <aside aria-label={title} className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-3 text-xs">
        <p className="font-medium">{title}</p>
        <a href={SPONSOR_CONTACT_URL} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
          Advertise here
        </a>
      </div>
      <ul className={cn('grid gap-2', listClassName)}>
        {shown.map((sponsor) => (
          <li key={sponsor.id}>
            <a
              href={sponsor.url}
              target="_blank"
              rel="sponsored noopener"
              className={cn('flex h-full items-center gap-3 rounded-lg border bg-card px-3 hover:bg-accent', height)}
            >
              <img src={sponsor.logo} alt="" className={cn('shrink-0 rounded-md object-contain', compact ? 'h-6 w-6' : 'h-8 w-8')} />
              <span className="min-w-0">
                <span className={cn('block truncate font-medium', compact ? 'text-xs' : 'text-sm')}>{sponsor.name}</span>
                <span className={cn('text-xs text-muted-foreground', compact ? 'line-clamp-1' : 'line-clamp-2')}>{sponsor.text}</span>
              </span>
            </a>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          // A narrow screen shows one empty place, so they do not push the tools down.
          <li key={`empty-${i}`} className={cn(i > 0 && 'hidden sm:block')}>
            <a
              href={SPONSOR_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'flex h-full items-center justify-center gap-2 rounded-lg border border-dashed px-3 text-muted-foreground hover:bg-accent',
                compact ? 'text-xs' : 'text-sm',
                height
              )}
            >
              <Plus aria-hidden className="h-4 w-4" />
              {emptyLabel}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}

/**
 * The main cards. On the `home` page they make one row of four on wide screens, with unsold
 * places. Elsewhere the column is narrow, so they stay two to a row.
 */
export default function SponsorCards({ home = false }: { home?: boolean }) {
  return (
    <SponsorBlock
      title="Featured sponsors"
      list={sponsors}
      emptyLabel={home ? 'Your product here' : undefined}
      listClassName={cn('sm:grid-cols-2', home && 'xl:grid-cols-4')}
    />
  )
}

/** The slimmer home page cards: a column beside the title on wide screens. */
export function SideSponsors({ className }: { className?: string }) {
  return (
    <SponsorBlock
      title="Sponsored"
      list={sideSponsors}
      emptyLabel="Your logo here"
      compact
      className={className}
      listClassName="sm:grid-cols-2 xl:grid-cols-1"
    />
  )
}
