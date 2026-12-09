import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { guides } from '@/config/guides'
import { tools } from '@/config/tools'
import Layout from '@/components/Layout'
import ErrorBoundary from '@/components/ErrorBoundary'
import ToolLoader from '@/components/ToolLoader'
import Home from '@/components/Home'
import { TooltipProvider } from '@/components/ui/tooltip'

const About = lazy(() => import('@/components/About'))
const GuidePage = lazy(() => import('@/components/GuidePage'))
const Guides = lazy(() => import('@/components/Guides'))
const PrivacyPolicy = lazy(() => import('@/components/PrivacyPolicy'))

export default function App() {
  return (
    <TooltipProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/about" element={<Suspense fallback={null}><About /></Suspense>} />
          <Route path="/guides" element={<Suspense fallback={null}><Guides /></Suspense>} />
          {guides.map((guide) => (
            <Route
              key={guide.id}
              path={guide.path}
              element={<ErrorBoundary key={guide.id}><Suspense fallback={null}><GuidePage id={guide.id} /></Suspense></ErrorBoundary>}
            />
          ))}
          <Route path="/privacy-policy" element={<Suspense fallback={null}><PrivacyPolicy /></Suspense>} />
          {tools.map((tool) => (
            <Route
              key={tool.id}
              path={tool.path}
              element={
                // Keyed so that an error in one tool clears when you open another.
                <ErrorBoundary key={tool.id}>
                  <Suspense fallback={<ToolLoader label={tool.label} icon={tool.icon} />}>
                    <tool.component />
                  </Suspense>
                </ErrorBoundary>
              }
            />
          ))}
          {tools.map(({ id, path, oldPath }) =>
            oldPath ? <Route key={`old-${id}`} path={oldPath} element={<Navigate to={path} replace />} /> : null
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </TooltipProvider>
  )
}
