import { Link } from 'react-router-dom'
import { infoPages } from '@/config/tools'
import { cn } from '@/lib/utils'

export default function FooterLinks({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Site information" className={cn('flex flex-wrap gap-4 border-t text-xs text-muted-foreground', className)}>
      {infoPages.map((page) => (
        <Link key={page.path} to={page.path} className="hover:text-foreground" onClick={onNavigate}>
          {page.label}
        </Link>
      ))}
    </nav>
  )
}
