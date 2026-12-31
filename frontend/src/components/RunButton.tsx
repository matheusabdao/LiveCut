import LiquidGlass from 'liquid-glass-react'
import { Play } from 'lucide-react'
import type { Theme } from '@/lib/types'

type Props = {
  theme: Theme
  running: boolean
  onRun: () => void
}

/**
 * Primary action built with rdev/liquid-glass-react.
 *
 * The component is a Fragment (two overlay divs + the pill), so it must sit
 * inside ``.run-slot`` to stay one flex item inside the action row. The
 * refraction only renders where SVG-filter backdrops work (WebView2 in the
 * desktop shell), and ``.run-glass`` degrades to a frosted pill elsewhere.
 */
export function RunButton({ theme, running, onRun }: Props) {
  return (
    <div className="run-slot">
      <LiquidGlass
        className={`run-glass${running ? ' is-disabled' : ''}`}
        displacementScale={64}
        blurAmount={0.12}
        saturation={150}
        aberrationIntensity={2}
        elasticity={0.3}
        cornerRadius={14}
        padding="11px 20px"
        overLight={theme === 'light'}
        onClick={() => {
          if (!running) onRun()
        }}
      >
        <span className="run-label">
          <Play size={15} fill="currentColor" strokeWidth={0} />
          Executar pipeline
        </span>
      </LiquidGlass>
    </div>
  )
}
