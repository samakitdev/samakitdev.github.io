import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { Outlet, useLocation } from 'react-router-dom'
import { guides } from '@/config/guides'
import { homePage, infoPages, tools } from '@/config/tools'
import { cn } from '@/lib/utils'
import { toolOpened } from '@/store/slices/toolListsSlice'
import CommandPalette from './CommandPalette'
import Modal from './Modal'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const ToolInfo = lazy(() => import('./ToolInfo'))

/** Below this width the sidebar is a menu that slides over the page. */
const narrow = window.matchMedia('(max-width: 767px)')

export default function Layout() {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const path = pathname.replace(/\/$/, '') || '/'
  const tool = tools.find((t) => t.path === path)

  const dispatch = useDispatch()
  const [sidebarShown, setSidebarShown] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searching, setSearching] = useState(false)

  const toolId = tool?.id
  useEffect(() => {
    if (toolId) dispatch(toolOpened(toolId))
  }, [toolId, dispatch])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMenuOpen(false)
        setSearching(true)
      }
    }
    // A menu left open would block the page once the window is wide.
    const onResize = () => setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    narrow.addEventListener('change', onResize)
    return () => {
      window.removeEventListener('keydown', onKey)
      narrow.removeEventListener('change', onResize)
    }
  }, [])

  const openSearch = () => {
    setMenuOpen(false)
    setSearching(true)
  }

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
    const page = tool ?? [homePage, ...infoPages, ...guides].find((p) => p.path === path)
    if (!page) return
    document.title = `${page.seoTitle} | SamaKit`
    document.querySelector('meta[name="description"]')?.setAttribute('content', page.description)
    // Present only on prerendered pages; they are all siblings, so only the last part changes.
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical) canonical.href = new URL(`.${page.path}`, canonical.href).href
  }, [pathname, path, tool])

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar onSearch={openSearch} className={cn('hidden border-r', sidebarShown && 'md:flex')} />
      {menuOpen && (
        <Modal label="Menu" onClose={() => setMenuOpen(false)} className="m-0 h-full max-h-none border-y-0 border-l-0">
          <Sidebar onSearch={openSearch} onNavigate={() => setMenuOpen(false)} className="h-full" />
        </Modal>
      )}
      {searching && <CommandPalette onClose={() => setSearching(false)} />}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          tool={tool}
          onMenu={() => (narrow.matches ? setMenuOpen(true) : setSidebarShown((shown) => !shown))}
          onSearch={openSearch}
        />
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
