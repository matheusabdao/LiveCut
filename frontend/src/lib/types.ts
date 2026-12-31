export type Theme = 'light' | 'dark'

export type Phrase = {
  text: string
  fromImage?: boolean
}

export type Settings = {
  theme: Theme
  quality: string
  sensitivity: number
  precision: number
  max_clips: number
  keep_downloaded: boolean
  skip_whisper: boolean
  skip_cut: boolean
  phrases: Phrase[]
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  quality: 'best',
  sensitivity: 60,
  precision: 50,
  max_clips: 8,
  keep_downloaded: false,
  skip_whisper: false,
  skip_cut: false,
  phrases: [],
}

export const QUALITY_OPTIONS = [
  { value: 'best', label: 'Melhor (stream-copy, sem perda)' },
  { value: '720p', label: '720p (re-encode)' },
  { value: '480p', label: '480p (mais rápido)' },
  { value: 'worst', label: 'Pior (arquivo menor)' },
] as const

export type LogLevel = '' | 'ok' | 'err' | 'warn'

export type LogLine = {
  id: number
  text: string
  level: LogLevel
}

export type StatusKind = '' | 'running' | 'done' | 'error'

export type ViewName = 'home' | 'settings'

/** Methods exposed by ``LiveCutApi`` in run_gui.py through pywebview. */
export type PywebviewApi = {
  get_settings: () => Promise<Partial<Settings>>
  save_settings: (settings: Settings) => Promise<boolean>
  get_version: () => Promise<string>
  browse_file: () => Promise<string | null>
  browse_output: () => Promise<string | null>
  open_output: (path: string) => Promise<void>
  paste_clipboard: () => Promise<string>
  ocr_image: () => Promise<string>
  run_pipeline: (
    source: string,
    output: string,
    settings: Settings,
  ) => Promise<void>
  stop_pipeline: () => Promise<void>
}
