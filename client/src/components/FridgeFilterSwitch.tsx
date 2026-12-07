import type { Ingredient } from '../types.ts'

/** On/off switch for "only show recipes that use my fridge ingredients". */
export function FridgeFilterSwitch({ on, ingredients, onChange }: { on: boolean; ingredients: Ingredient[]; onChange: (on: boolean) => void }) {
  const names = ingredients.map((i) => `${i.emoji} ${i.name}`).join(', ')
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-sky-soft/70 px-3 py-2.5 text-sm">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className={`relative h-6 w-11 shrink-0 rounded-full ring-sky/60 transition peer-focus-visible:ring-2 ${on ? 'bg-sky' : 'bg-ink/20'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      <span>
        <span className="font-bold">Only show recipes that use my fridge</span>
        <span className="block text-xs text-ink/60">
          {on ? `Each meal uses at least one of: ${names}` : 'Off: showing every meal that fits your other preferences.'}
        </span>
      </span>
    </label>
  )
}
