import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Background } from '@/components/Background'
import { Sidebar } from '@/components/Sidebar'
import type { ViewName } from '@/lib/types'
import { useLiveCut } from '@/lib/useLiveCut'
import { HomeView } from '@/views/HomeView'
import { SettingsView } from '@/views/SettingsView'

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]

export default function App() {
  const store = useLiveCut()
  const [view, setView] = useState<ViewName>('home')

  return (
    <>
      <Background />

      <div className="app">
        <Sidebar
          view={view}
          onNavigate={setView}
          theme={store.settings.theme}
          onToggleTheme={store.toggleTheme}
          version={store.version}
        />

        <main className="main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: EASE }}
            >
              {view === 'home' ? (
                <HomeView store={store} />
              ) : (
                <SettingsView store={store} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <div className={`toast${store.toast ? ' show' : ''}`}>{store.toast}</div>
    </>
  )
}
