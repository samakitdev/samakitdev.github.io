import { lazy, Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { homePage, tools } from '@/config/tools'
import { cn } from '@/lib/utils'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const ToolInfo = lazy(() => import('./ToolInfo'))

export default function Layout() {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const tool = tools.find((t) => t.path === pathname.replace(/\/$/, ''))

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
    const page = tool ?? (pathname === '/' ? homePage : undefined)
    if (!page) return
    document.title = `${page.seoTitle} | SamaKit`
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description)
    // Present only on prerendered pages; they are all siblings, so only the last part changes.
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) canonical.href = new URL(`.${page.path}`, canonical.href).href
  }, [pathname, tool])

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar />
        <main ref={mainRef} className="flex flex-1 flex-col overflow-auto p-3 sm:p-6">
          {/* A tool fills the window, leaving the top of its explanation in view below. */}
          <div className={cn('shrink-0', tool && 'md:-m-px md:h-[calc(100%-3.5rem)] md:overflow-auto md:p-px')}>
            <Outlet />
          </div>
          {tool && (
            <Suspense fallback={null}>
              <ToolInfo key={tool.id} id={tool.id} />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  )
}
