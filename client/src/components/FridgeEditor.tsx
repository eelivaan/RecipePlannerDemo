import type { Ingredient, Preferences } from '../types.ts'
import { IngredientPicker } from './IngredientPicker.tsx'

type Fridge = Pick<Preferences, 'atHome' | 'atHomeQty'>

/** The fridge list: search to add ingredients, and optionally type how much of each you have. */
export function FridgeEditor({ catalog, fridge, onChange }: {
  catalog: Ingredient[]; fridge: Fridge; onChange: (atHome: string[], atHomeQty: Record<string, number>) => void
}) {
  const byId = new Map(catalog.map((i) => [i.id, i]))

  const setItems = (ids: string[]) =>
    onChange(ids, Object.fromEntries(Object.entries(fridge.atHomeQty).filter(([id]) => ids.includes(id))))

  const setQty = (id: string, raw: string) => {
    const next = { ...fridge.atHomeQty }
    const n = Number(raw)
    if (raw.trim() === '' || !Number.isFinite(n)) delete next[id] // empty = amount not tracked
    else next[id] = Math.max(0, n)
    onChange(fridge.atHome, next)
  }

  return (
    <div className="space-y-2">
      {fridge.atHome.length > 0 && (
        <ul className="divide-y divide-white rounded-2xl bg-sky-soft/70 px-3">
          {fridge.atHome.map((id) => {
            const ing = byId.get(id)
            if (!ing) return null
            const qty = fridge.atHomeQty[id]
            return (
              <li key={id} className="flex items-center gap-2 py-1.5 text-sm">
                <span className="text-lg">{ing.emoji}</span>
                <span className={`flex-1 font-semibold ${qty === 0 ? 'text-ink/40 line-through' : ''}`}>{ing.name}</span>
                <input type="number" min={0} step="any" inputMode="decimal" value={qty ?? ''} placeholder="amount"
                  aria-label={`How much ${ing.name} you have, in ${ing.unit}`} onChange={(e) => setQty(id, e.target.value)}
                  className="w-20 rounded-full bg-white px-3 py-1 text-right outline-none ring-sky/50 focus:ring-2" />
                <span className="w-12 text-xs text-ink/50">{ing.unit}</span>
                <button type="button" onClick={() => setItems(fridge.atHome.filter((x) => x !== id))} aria-label={`Remove ${ing.name}`}
                  className="h-6 w-6 rounded-full text-ink/40 transition hover:bg-white hover:text-rose-600">✕</button>
              </li>
            )
          })}
        </ul>
      )}
      <IngredientPicker catalog={catalog} selected={fridge.atHome} onChange={setItems} tone="sky" showSelected={false}
        placeholder="Search ingredients… (e.g. eggs)" />
      {fridge.atHome.length > 0 && <p className="text-xs text-ink/50">Not sure how much? Leave the amount empty and we'll assume you have enough.</p>}
    </div>
  )
}
