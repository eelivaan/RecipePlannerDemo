import { useState, type ReactNode } from 'react'
import type { Ingredient, Preferences } from '../types.ts'
import { ALLERGENS, CUISINES, DIETS } from '../lib/preferences.ts'
import { Card, Chip, PrimaryButton, SectionBar } from './ui.tsx'
import { IngredientPicker } from './IngredientPicker.tsx'
import { FridgeEditor } from './FridgeEditor.tsx'

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function PreferencesStep({ prefs, setPrefs, catalog, matchCount, total, onNext, fridgeFilter, fridgeFilterOn }: {
  prefs: Preferences; setPrefs: (p: Preferences) => void; catalog: Ingredient[]; matchCount: number; total: number; onNext: () => void
  /** The fridge filter switch (empty when there's nothing in the fridge to filter by) */
  fridgeFilter: ReactNode; fridgeFilterOn: boolean
}) {
  const [custom, setCustom] = useState('')
  const set = <K extends keyof Preferences>(k: K, v: Preferences[K]) => setPrefs({ ...prefs, [k]: v })
  const addCustom = () => {
    const t = custom.trim()
    if (t.length >= 2 && !prefs.customAllergies.includes(t)) set('customAllergies', [...prefs.customAllergies, t])
    setCustom('')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card className="space-y-7">
        <section>
          <SectionBar hint="We'll only show meals that fit.">🥗 Diet</SectionBar>
          <div className="flex flex-wrap gap-2">
            {DIETS.map((d) => <Chip key={d.id} active={prefs.diet === d.id} onClick={() => set('diet', d.id)}>{d.emoji} {d.label}</Chip>)}
          </div>
        </section>

        <section>
          <SectionBar hint="Meals containing these are never shown.">⚠️ Allergies & intolerances</SectionBar>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => (
              <Chip key={a.id} tone="red" active={prefs.allergies.includes(a.id)} onClick={() => set('allergies', toggle(prefs.allergies, a.id))}>
                {a.emoji} {a.label}
              </Chip>
            ))}
            {prefs.customAllergies.map((t) => (
              <Chip key={t} tone="red" active onClick={() => set('customAllergies', prefs.customAllergies.filter((x) => x !== t))}>✏️ {t} ✕</Chip>
            ))}
          </div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); addCustom() }}>
            <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Add other allergy, e.g. mushroom, garlic…"
              className="flex-1 rounded-full bg-berry-soft/60 px-4 py-2 text-sm outline-none ring-berry/40 focus:ring-2" />
            <button className="rounded-full bg-ink px-4 text-sm font-bold text-white">Add</button>
          </form>
        </section>

        <section>
          <SectionBar hint="Swipe deck shows these first.">🌍 Favourite cuisines</SectionBar>
          <div className="flex flex-wrap gap-2">
            {CUISINES.map((c) => <Chip key={c} tone="sky" active={prefs.cuisines.includes(c)} onClick={() => set('cuisines', toggle(prefs.cuisines, c))}>{c}</Chip>)}
          </div>
        </section>
      </Card>

      <Card className="space-y-7">
        <section>
          <SectionBar hint="Recipes with these ingredients are skipped.">👎 Ingredients I dislike</SectionBar>
          <IngredientPicker catalog={catalog} selected={prefs.dislikes} onChange={(v) => set('dislikes', v)} tone="berry" placeholder="Search ingredients… (e.g. mushrooms)" />
        </section>

        <section>
          <SectionBar hint="The planner uses these up first, and your shopping list only asks for what's missing.">🧊 Already in my fridge</SectionBar>
          <FridgeEditor catalog={catalog} fridge={prefs} onChange={(atHome, atHomeQty) => setPrefs({ ...prefs, atHome, atHomeQty })} />
          {fridgeFilter && <div className="mt-3">{fridgeFilter}</div>}
        </section>

        <section>
          <SectionBar>⏱ Cooking time & people</SectionBar>
          <div className="grid grid-cols-2 gap-4 px-1">
            <label className="block">
              <span className="text-sm font-bold">Max cooking time: {prefs.maxMinutes} min</span>
              <input type="range" min={10} max={60} step={5} value={prefs.maxMinutes} onChange={(e) => set('maxMinutes', +e.target.value)} className="mt-2 w-full accent-berry" />
            </label>
            <div>
              <span className="text-sm font-bold">👥 Cooking for</span>
              <div className="mt-1 flex items-center gap-3">
                <button className="h-8 w-8 rounded-full bg-berry-soft font-bold" onClick={() => set('people', Math.max(1, prefs.people - 1))}>−</button>
                <span className="text-xl font-extrabold">{prefs.people}</span>
                <button className="h-8 w-8 rounded-full bg-berry-soft font-bold" onClick={() => set('people', Math.min(8, prefs.people + 1))}>+</button>
              </div>
            </div>
          </div>
        </section>
      </Card>

      <div className="flex flex-col items-center gap-2">
        <p className="text-center text-sm font-semibold text-ink/70">
          <span className="text-berry">{matchCount}</span> of {total} meals match your preferences{fridgeFilterOn && ' and use something from your fridge'}
        </p>
        <PrimaryButton onClick={onNext} disabled={matchCount === 0}>Start swiping →</PrimaryButton>
      </div>
    </div>
  )
}
