import { useMemo, useState } from 'react'
import type { Ingredient } from '../types.ts'
import { Chip } from './ui.tsx'

export function IngredientPicker({ catalog, selected, onChange, tone, placeholder, showSelected = true }: {
  catalog: Ingredient[]; selected: string[]; onChange: (ids: string[]) => void; tone: 'berry' | 'sky' | 'red'; placeholder: string; showSelected?: boolean
}) {
  const [q, setQ] = useState('')
  const matches = useMemo(
    () => catalog.filter((i) => !selected.includes(i.id) && i.name.toLowerCase().includes(q.toLowerCase())).slice(0, q ? 12 : 8),
    [catalog, selected, q],
  )
  const byId = new Map(catalog.map((i) => [i.id, i]))
  return (
    <div className="space-y-2">
      {showSelected && <div className="flex flex-wrap gap-1.5">
        {selected.map((id) => (
          <Chip key={id} active tone={tone} onClick={() => onChange(selected.filter((x) => x !== id))} title="Remove">
            {byId.get(id)?.emoji} {byId.get(id)?.name ?? id} ✕
          </Chip>
        ))}
      </div>}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
        className="w-full rounded-full bg-berry-soft/60 px-4 py-2 text-sm outline-none ring-berry/40 focus:ring-2" />
      <div className="flex flex-wrap gap-1.5">
        {matches.map((i) => (
          <Chip key={i.id} onClick={() => { onChange([...selected, i.id]); setQ('') }}>+ {i.emoji} {i.name}</Chip>
        ))}
      </div>
    </div>
  )
}
