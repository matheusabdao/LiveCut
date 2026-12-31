import { House, Moon, Scissors, Settings, Sun } from 'lucide-react'
import { motion } from 'motion/react'
import type { ComponentType } from 'react'
import type { Theme, ViewName } from '@/lib/types'

type IconType = ComponentType<{ size?: number | string; className?: string }>

const NAV: ReadonlyArray<{ id: ViewName; label: string; icon: IconType }> = [
  { id: 'home', label: 'Início', icon: House },
  { id: 'settings', label: 'Configurações', icon: Settings },
]

type Props = {
  view: ViewName
  onNavigate: (view: ViewName) => void
  theme: Theme
  onToggleTheme: () => void
  version: string
}

export function Sidebar({
  view,
  onNavigate,
  theme,
  onToggleTheme,
  version,
}: Props) {
  return (
    <aside className="sidebar glass">
      <div className="brand">
        <div className="brand-mark">
          <Scissors size={20} strokeWidth={2.4} />
        </div>
        <div className="brand-text">
          <div className="brand-name">LiveCut</div>
          <div className="brand-sub">Local VOD Clipper</div>
        </div>
      </div>

      <nav className="nav">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = view === id
          return (
            <button
              key={id}
              type="button"
              className={`nav-item${active ? ' active' : ''}`}
              onClick={() => onNavigate(id)}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <Icon size={18} />
              <span>{label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="btn btn-icon"
          title="Alternar tema"
          aria-label="Alternar tema"
          onClick={onToggleTheme}
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <div className="version">{version ? `v${version}` : ''}</div>
      </div>
    </aside>
  )
}
