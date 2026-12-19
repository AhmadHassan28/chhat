import { lazy, Suspense } from 'react'
import { LangProvider, useI18n } from './lib/i18n.js'
import { useHashRoute } from './lib/router.js'
import { DataProvider } from './state/DataContext.jsx'
import { PersonaProvider } from './state/PersonaContext.jsx'
import { FeedbackProvider } from './state/FeedbackContext.jsx'
import Header from './components/Header.jsx'
import BottomNav from './components/BottomNav.jsx'
import Footer from './components/Footer.jsx'
import DupattaGame from './components/DupattaGame.jsx'
import Landing from './pages/Landing.jsx'
import Today from './pages/Today.jsx'
import Week from './pages/Week.jsx'
import Pakistan from './pages/Pakistan.jsx'
import Science from './pages/Science.jsx'
import Boundary from './components/Boundary.jsx'

// The game is a separate chunk: nobody pays for it unless they open #khel.
const Khel = lazy(() => import('./pages/Khel.jsx'))
function KhelFailed() {
  const { t } = useI18n()
  return <p className="card-quiet mt-4">🧺 {t('khel.failed')}</p>
}
function KhelPage() {
  return (
    <Boundary fallback={<KhelFailed />}>
      <Suspense fallback={<div className="aspect-[6/5] w-full animate-pulse rounded-[24px] bg-neel-soft" />}>
        <Khel />
      </Suspense>
    </Boundary>
  )
}

const PAGES = { landing: Landing, today: Today, week: Week, pakistan: Pakistan, science: Science, khel: KhelPage }

function Shell() {
  const route = useHashRoute()
  const Page = PAGES[route] ?? Today
  return (
    <>
      <Header />
      <main key={route} className="page-enter mx-auto max-w-md space-y-4 overflow-x-clip px-4 pt-2">
        <Page />
      </main>
      <Footer />
      <BottomNav route={route} />
      <DupattaGame />
    </>
  )
}

export default function App() {
  return (
    <LangProvider>
      <PersonaProvider>
        <DataProvider>
          <FeedbackProvider>
            <Shell />
          </FeedbackProvider>
        </DataProvider>
      </PersonaProvider>
    </LangProvider>
  )
}
