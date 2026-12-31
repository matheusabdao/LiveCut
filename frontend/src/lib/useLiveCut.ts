import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePywebview } from './pywebview'
import {
  DEFAULT_SETTINGS,
  type LogLevel,
  type LogLine,
  type Phrase,
  type Settings,
  type StatusKind,
  type Theme,
} from './types'

const THEME_KEY = 'livecut_theme'
const MAX_LOG_LINES = 1500

function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function normalizePhrases(raw: unknown): Phrase[] {
  if (!Array.isArray(raw)) return []
  const out: Phrase[] = []
  for (const item of raw) {
    if (typeof item === 'string') {
      if (item.trim()) out.push({ text: item, fromImage: false })
      continue
    }
    if (item && typeof item === 'object' && 'text' in item) {
      const rec = item as { text?: unknown; fromImage?: unknown }
      if (typeof rec.text === 'string' && rec.text.trim()) {
        out.push({ text: rec.text, fromImage: Boolean(rec.fromImage) })
      }
    }
  }
  return out
}

export function useLiveCut() {
  const api = usePywebview()
  const isDesktop = api !== null

  const [settings, setSettings] = useState<Settings>(() => ({
    ...DEFAULT_SETTINGS,
    theme: readStoredTheme(),
  }))
  const [version, setVersion] = useState('')
  const [log, setLog] = useState<LogLine[]>([])
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState<{ text: string; kind: StatusKind }>({
    text: 'Pronto',
    kind: '',
  })
  const [toast, setToast] = useState('')

  const logId = useRef(0)
  const hydrated = useRef(false)
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  // ------------------------------------------------------------------
  // Theme
  // ------------------------------------------------------------------
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    try {
      localStorage.setItem(THEME_KEY, settings.theme)
    } catch {
      /* ignore private-mode failures */
    }
  }, [settings.theme])

  // ------------------------------------------------------------------
  // Log + toast helpers
  // ------------------------------------------------------------------
  const appendLog = useCallback((text: string, level: LogLevel = '') => {
    setLog((prev) => {
      const next = prev.concat({ id: (logId.current += 1), text, level })
      return next.length > MAX_LOG_LINES ? next.slice(-MAX_LOG_LINES) : next
    })
  }, [])

  const clearLog = useCallback(() => setLog([]), [])

  const showToast = useCallback((message: string) => setToast(message), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(timer)
  }, [toast])

  // ------------------------------------------------------------------
  // Python -> JS callbacks
  // ------------------------------------------------------------------
  useEffect(() => {
    window.onLog = (line, level) => appendLog(line, (level || '') as LogLevel)
    window.onPipelineDone = (ok, message) => {
      setRunning(false)
      setStatus(
        ok ? { text: 'Concluído', kind: 'done' } : { text: 'Erro', kind: 'error' },
      )
      if (message) appendLog(message, ok ? 'ok' : 'err')
    }
    return () => {
      window.onLog = undefined
      window.onPipelineDone = undefined
    }
  }, [appendLog])

  // ------------------------------------------------------------------
  // Load persisted settings once the bridge is available
  // ------------------------------------------------------------------
  useEffect(() => {
    let alive = true
    void (async () => {
      let loaded: Settings = { ...DEFAULT_SETTINGS, theme: readStoredTheme() }
      let loadedVersion = ''
      if (api) {
        try {
          const saved = await api.get_settings()
          if (saved && typeof saved === 'object') {
            loaded = { ...loaded, ...saved }
          }
          loadedVersion = String((await api.get_version()) ?? '')
        } catch (err) {
          console.warn('LiveCut: failed to load settings', err)
        }
      }
      if (!alive) return
      loaded.phrases = normalizePhrases(loaded.phrases)
      setSettings(loaded)
      setVersion(loadedVersion)
      hydrated.current = true
      if (!api) {
        appendLog('Modo desenvolvimento: pywebview não conectado.\n', 'warn')
      }
    })()
    return () => {
      alive = false
    }
  }, [api, appendLog])

  // ------------------------------------------------------------------
  // Persist settings (debounced so sliders do not hammer the disk)
  // ------------------------------------------------------------------
  const persist = useCallback(
    async (next: Settings) => {
      if (!api) return
      try {
        await api.save_settings(next)
      } catch (err) {
        console.warn('LiveCut: failed to save settings', err)
      }
    },
    [api],
  )

  useEffect(() => {
    if (!hydrated.current) return
    const timer = setTimeout(() => void persist(settings), 400)
    return () => clearTimeout(timer)
  }, [settings, persist])

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }))
  }, [])

  // ------------------------------------------------------------------
  // Phrases
  // ------------------------------------------------------------------
  const addPhrase = useCallback(
    (text: string, fromImage = false) => {
      const clean = text.trim()
      if (!clean) return false
      let duplicated = false
      setSettings((prev) => {
        if (
          prev.phrases.some(
            (p) => p.text.toLowerCase() === clean.toLowerCase(),
          )
        ) {
          duplicated = true
          return prev
        }
        return { ...prev, phrases: prev.phrases.concat({ text: clean, fromImage }) }
      })
      if (duplicated) {
        showToast('Frase já adicionada')
        return false
      }
      return true
    },
    [showToast],
  )

  const removePhrase = useCallback((index: number) => {
    setSettings((prev) => ({
      ...prev,
      phrases: prev.phrases.filter((_, i) => i !== index),
    }))
  }, [])

  const setPhrases = useCallback((phrases: Phrase[]) => {
    setSettings((prev) => ({ ...prev, phrases }))
  }, [])

  // ------------------------------------------------------------------
  // Pipeline
  // ------------------------------------------------------------------
  const runPipeline = useCallback(
    async (source: string, output: string) => {
      const trimmed = source.trim()
      if (!trimmed) {
        showToast('Cole um link ou escolha um arquivo primeiro')
        return
      }
      setLog([])
      setRunning(true)
      setStatus({ text: 'Executando…', kind: 'running' })
      appendLog('Iniciando pipeline…\n')

      if (!api) {
        appendLog('[dev] simulando execução (pywebview ausente)\n', 'warn')
        setTimeout(() => {
          setRunning(false)
          setStatus({ text: 'Concluído', kind: 'done' })
        }, 1500)
        return
      }
      try {
        await api.run_pipeline(trimmed, output.trim(), settingsRef.current)
      } catch (err) {
        appendLog(`Erro ao iniciar: ${(err as Error).message}\n`, 'err')
        setRunning(false)
        setStatus({ text: 'Erro', kind: 'error' })
      }
    },
    [api, appendLog, showToast],
  )

  const stopPipeline = useCallback(async () => {
    if (!api) return
    try {
      await api.stop_pipeline()
    } catch (err) {
      console.warn('LiveCut: stop failed', err)
    }
  }, [api])

  // ------------------------------------------------------------------
  // File dialogs + OCR
  // ------------------------------------------------------------------
  const browseFile = useCallback(async (): Promise<string | null> => {
    if (!api) return null
    try {
      return (await api.browse_file()) || null
    } catch {
      return null
    }
  }, [api])

  const browseOutput = useCallback(async (): Promise<string | null> => {
    if (!api) return null
    try {
      return (await api.browse_output()) || null
    } catch {
      return null
    }
  }, [api])

  const openOutput = useCallback(
    async (path: string) => {
      if (!api) return
      try {
        await api.open_output(path)
      } catch {
        showToast('Não foi possível abrir a pasta')
      }
    },
    [api, showToast],
  )

  const pasteUrl = useCallback(async (): Promise<string | null> => {
    if (!api) {
      showToast('Modo desenvolvimento: cole manualmente')
      return null
    }
    try {
      return (await api.paste_clipboard()) || null
    } catch {
      return null
    }
  }, [api, showToast])

  const ocrImage = useCallback(async (): Promise<string | null> => {
    if (!api) {
      showToast('Modo desenvolvimento: OCR indisponível')
      return null
    }
    showToast('Analisando imagem…')
    try {
      const text = await api.ocr_image()
      if (text && text.trim()) {
        addPhrase(text.trim(), true)
        showToast('Texto extraído e adicionado')
        return text.trim()
      }
      showToast('Nenhum texto encontrado na imagem')
      return null
    } catch (err) {
      showToast(`Erro ao ler a imagem: ${(err as Error).message || err}`)
      return null
    }
  }, [api, addPhrase, showToast])

  const saveNow = useCallback(async () => {
    const current = settingsRef.current
    await persist(current)
    showToast('Configurações salvas')
  }, [persist, showToast])

  return useMemo(
    () => ({
      isDesktop,
      settings,
      version,
      log,
      running,
      status,
      toast,
      patchSettings,
      toggleTheme,
      addPhrase,
      removePhrase,
      setPhrases,
      runPipeline,
      stopPipeline,
      browseFile,
      browseOutput,
      openOutput,
      pasteUrl,
      ocrImage,
      clearLog,
      showToast,
      saveNow,
    }),
    [
      isDesktop,
      settings,
      version,
      log,
      running,
      status,
      toast,
      patchSettings,
      toggleTheme,
      addPhrase,
      removePhrase,
      setPhrases,
      runPipeline,
      stopPipeline,
      browseFile,
      browseOutput,
      openOutput,
      pasteUrl,
      ocrImage,
      clearLog,
      showToast,
      saveNow,
    ],
  )
}

export type LiveCutStore = ReturnType<typeof useLiveCut>
