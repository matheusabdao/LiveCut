import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Image as ImageIcon, Plus, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import type { Phrase } from '@/lib/types'

type ChipProps = {
  phrase: Phrase
  onRemove: () => void
}

function PhraseChip({ phrase, onRemove }: ChipProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: phrase.text })

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`chip${phrase.fromImage ? ' from-image' : ''}${
        isDragging ? ' dragging' : ''
      }`}
    >
      <span
        className="chip-grip"
        title="Arrastar para reordenar"
        {...attributes}
        {...(listeners ?? {})}
      >
        <GripVertical size={13} />
      </span>
      <span
        className="chip-text"
        title={phrase.fromImage ? `${phrase.text} (de screenshot)` : phrase.text}
      >
        {phrase.text}
      </span>
      <button
        type="button"
        className="chip-remove"
        onClick={onRemove}
        title="Remover"
        aria-label={`Remover ${phrase.text}`}
      >
        <X size={13} />
      </button>
    </div>
  )
}

type Props = {
  phrases: Phrase[]
  onAdd: (text: string) => boolean
  onRemove: (index: number) => void
  onReorder: (phrases: Phrase[]) => void
  onOcr: () => Promise<string | null>
}

export function PhraseList({
  phrases,
  onAdd,
  onRemove,
  onReorder,
  onOcr,
}: Props) {
  const [draft, setDraft] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const ids = phrases.map((p) => p.text)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(phrases, from, to))
  }

  const submit = () => {
    if (onAdd(draft)) setDraft('')
  }

  return (
    <>
      <div className="field">
        <label className="field-label" htmlFor="phraseInput">
          Nova frase
        </label>
        <div className="input-row">
          <input
            id="phraseInput"
            className="input"
            value={draft}
            placeholder="Ex: ele pulou, que tiro, kkkkk"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submit()
              }
            }}
          />
          <button type="button" className="btn btn-secondary" onClick={submit}>
            <Plus size={14} />
            Adicionar
          </button>
        </div>
      </div>

      <div className="field">
        <label className="field-label">Ou envie um screenshot do chat</label>
        <div className="input-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void onOcr()}
          >
            <ImageIcon size={14} />
            Enviar imagem (OCR)
          </button>
          <span className="field-hint">
            Extraímos o texto da imagem automaticamente.
          </span>
        </div>
      </div>

      {phrases.length === 0 ? (
        <div className="field-hint">
          Nenhuma frase ainda. Arraste pelos pontos para reordenar a prioridade.
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={ids} strategy={rectSortingStrategy}>
            <div className="chips">
              {phrases.map((phrase, index) => (
                <PhraseChip
                  key={phrase.text}
                  phrase={phrase}
                  onRemove={() => onRemove(index)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </>
  )
}
