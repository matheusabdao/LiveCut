import { useEffect, useState } from 'react'
import type { LogLevel, PywebviewApi } from './types'

declare global {
  interface Window {
    pywebview?: { api: PywebviewApi }
    onLog?: (line: string, level: LogLevel) => void
    onPipelineDone?: (ok: boolean, message: string) => void
  }
}

/**
 * Resolve the pywebview JS bridge.
 *
 * The bridge is injected asynchronously, so it may be undefined on the first
 * render. When that happens we wait for the ``pywebviewready`` event and swap
 * it in. In a plain browser (``npm run dev``) this stays ``null`` forever and
 * the UI runs in offline demo mode.
 */
export function usePywebview(): PywebviewApi | null {
  const [api, setApi] = useState<PywebviewApi | null>(
    () => window.pywebview?.api ?? null,
  )

  useEffect(() => {
    if (api) return
    const onReady = () => setApi(window.pywebview?.api ?? null)
    window.addEventListener('pywebviewready', onReady)
    // The event may have fired between render and effect.
    if (window.pywebview?.api) onReady()
    return () => window.removeEventListener('pywebviewready', onReady)
  }, [api])

  return api
}
