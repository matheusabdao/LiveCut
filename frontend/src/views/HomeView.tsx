import NumberFlow from '@number-flow/react'
import { ClipboardPaste, Eraser, FolderOpen, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { RunButton } from '@/components/RunButton'
import type { LiveCutStore } from '@/lib/useLiveCut'

export function HomeView({ store }: { store: LiveCutStore }) {
  const [source, setSource] = useState('')
  const [output, setOutput] = useState('')
  const logRef = useRef<HTMLPreElement>(null)

  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [store.log])

  const pickFile = async () => {
    const path = await store.browseFile()
    if (path) setSource(path)
  }

  const pickOutput = async () => {
    const path = await store.browseOutput()
    if (path) setOutput(path)
  }

  const paste = async () => {
    const text = await store.pasteUrl()
    if (text) setSource(text.trim())
  }

  const { settings, status, log } = store

  return (
    <section className="view">
      <header className="view-header">
        <h1>Cortar uma live</h1>
        <p>
          Cole o link do VOD ou escolha um arquivo. Tudo roda no seu computador.
        </p>
      </header>

      <div className="panel glass">
        <div className="field">
          <label className="field-label" htmlFor="sourceInput">
            Fonte do vídeo
          </label>
          <div className="input-row">
            <input
              id="sourceInput"
              className="input"
              value={source}
              placeholder="https://kick.com/user/videos/UUID"
              onChange={(e) => setSource(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void pickFile()}
            >
              Arquivo
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void paste()}
            >
              <ClipboardPaste size={14} />
              Colar URL
            </button>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="outputInput">
            Salvar clipes em
          </label>
          <div className="input-row">
            <input
              id="outputInput"
              className="input"
              value={output}
              placeholder="Pasta padrão do LiveCut"
              onChange={(e) => setOutput(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void pickOutput()}
            >
              Escolher
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void store.openOutput(output)}
            >
              <FolderOpen size={14} />
              Abrir pasta
            </button>
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value">
            <NumberFlow value={settings.max_clips} />
          </span>
          <span className="stat-label">Máximo de clipes</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            <NumberFlow value={settings.phrases.length} />
          </span>
          <span className="stat-label">Frases ativas</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            <NumberFlow value={settings.sensitivity} />
          </span>
          <span className="stat-label">Sensibilidade</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            <NumberFlow value={settings.precision} />
          </span>
          <span className="stat-label">Precisão</span>
        </div>
      </div>

      <div className="action-row">
        <RunButton
          theme={settings.theme}
          running={store.running}
          onRun={() => void store.runPipeline(source, output)}
        />
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => void store.stopPipeline()}
          disabled={!store.running}
        >
          <Square size={13} fill="currentColor" strokeWidth={0} />
          Parar
        </button>
        <div className="status">
          <span className={`status-dot ${status.kind}`} />
          <span>{status.text}</span>
        </div>
      </div>

      <div className={`progress-wrap${store.running ? ' visible' : ''}`}>
        <div
          className={`progress-bar${store.running ? ' indeterminate' : ''}`}
        >
          <div className="progress-fill" />
        </div>
      </div>

      <div className="panel glass log-panel">
        <div className="log-header">
          <span>Log</span>
          <button
            type="button"
            className="btn btn-ghost btn-mini"
            onClick={store.clearLog}
          >
            <Eraser size={12} />
            Limpar
          </button>
        </div>
        <pre className="log" ref={logRef}>
          {log.length === 0 ? (
            <span className="log-empty">Sem atividade ainda.</span>
          ) : (
            log.map((line) => (
              <span key={line.id} className={line.level}>
                {line.text.endsWith('\n') ? line.text : `${line.text}\n`}
              </span>
            ))
          )}
        </pre>
      </div>
    </section>
  )
}
