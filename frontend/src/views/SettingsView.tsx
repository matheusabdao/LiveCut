import NumberFlow from '@number-flow/react'
import { motion } from 'motion/react'
import { PhraseList } from '@/components/PhraseList'
import { QUALITY_OPTIONS } from '@/lib/types'
import type { LiveCutStore } from '@/lib/useLiveCut'

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

type SliderProps = {
  label: string
  value: number
  hint: string
  onChange: (value: number) => void
}

function SliderField({ label, value, hint, onChange }: SliderProps) {
  return (
    <div className="field">
      <div className="field-label">
        <span>{label}</span>
        <span className="field-value">
          <NumberFlow value={value} />
        </span>
      </div>
      <input
        className="slider"
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="field-hint">{hint}</div>
    </div>
  )
}

type SwitchProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-track">
        <motion.span
          className="toggle-knob"
          animate={{ x: checked ? 18 : 0 }}
          transition={{ type: 'spring', stiffness: 520, damping: 34 }}
        />
      </span>
      <span className="switch-text">{label}</span>
    </label>
  )
}

export function SettingsView({ store }: { store: LiveCutStore }) {
  const s = store.settings

  return (
    <section className="view">
      <header className="view-header">
        <h1>Configurações</h1>
        <p>Ajuste como o LiveCut encontra e corta os melhores momentos.</p>
      </header>

      <div className="panel glass">
        <h2 className="panel-title">Análise</h2>

        <SliderField
          label="Sensibilidade ao chat"
          value={s.sensitivity}
          hint="Mais alto = mais peso em palavras-chave e frases de hype. Mais baixo = foco no volume do áudio."
          onChange={(v) => store.patchSettings({ sensitivity: v })}
        />

        <SliderField
          label="Precisão vs Velocidade"
          value={s.precision}
          hint="Mais para velocidade = modelo Whisper menor e mais rápido. Mais para precisão = modelo maior e mais preciso."
          onChange={(v) => store.patchSettings({ precision: v })}
        />

        <div className="field">
          <label className="field-label" htmlFor="maxClips">
            Quantidade máxima de clipes
          </label>
          <input
            id="maxClips"
            className="input"
            type="number"
            min={1}
            max={30}
            value={s.max_clips}
            onChange={(e) =>
              store.patchSettings({
                max_clips: clamp(parseInt(e.target.value, 10) || 1, 1, 30),
              })
            }
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="quality">
            Qualidade do download
          </label>
          <select
            id="quality"
            className="input"
            value={s.quality}
            onChange={(e) => store.patchSettings({ quality: e.target.value })}
          >
            {QUALITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel glass">
        <h2 className="panel-title">Frases e interações customizadas</h2>
        <p className="panel-desc">
          Adicione bordões, frases que o chat costuma usar ou momentos marcantes.
          O LiveCut dá prioridade a trechos onde essas frases aparecem.
        </p>
        <PhraseList
          phrases={s.phrases}
          onAdd={(text) => store.addPhrase(text, false)}
          onRemove={store.removePhrase}
          onReorder={store.setPhrases}
          onOcr={store.ocrImage}
        />
      </div>

      <div className="panel glass">
        <h2 className="panel-title">Opções avançadas</h2>
        <div className="toggle-row">
          <Switch
            label="Manter o VOD baixado na pasta temp"
            checked={s.keep_downloaded}
            onChange={(v) => store.patchSettings({ keep_downloaded: v })}
          />
          <Switch
            label="Pular transcrição (mais rápido, só picos de áudio)"
            checked={s.skip_whisper}
            onChange={(v) => store.patchSettings({ skip_whisper: v })}
          />
          <Switch
            label="Pular corte final (só gerar relatório)"
            checked={s.skip_cut}
            onChange={(v) => store.patchSettings({ skip_cut: v })}
          />
        </div>
      </div>

      <div className="action-row">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void store.saveNow()}
        >
          Salvar configurações
        </button>
        <span className="save-hint">
          As alterações também são salvas automaticamente.
        </span>
      </div>
    </section>
  )
}
