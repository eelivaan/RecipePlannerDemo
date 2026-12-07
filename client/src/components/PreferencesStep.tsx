import { useMemo, useState } from 'react'
import type { Ingredient, Preferences } from '../types.ts'
import { ALLERGENS, CUISINES, DIETS } from '../lib/preferences.ts'
import { Card, Chip, PrimaryButton, SectionTitle } from './ui.tsx'

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function IngredientPicker({ catalog, selected, onChange, tone, placeholder }: {
  catalog: Ingredient[]; selected: string[]; onChange: (ids: string[]) => void; tone: 'berry' | 'sky' | 'red'; placeholder: string
}) {
  const [q, setQ] = useState('')
  const matches = useMemo(
    () => catalog.filter((i) => !selected.includes(i.id) && i.name.toLowerCase().includes(q.toLowerCase())).slice(0, q ? 12 : 8),
    [catalog, selected, q],
  )
  const byId = new Map(catalog.map((i) => [i.id, i]))
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {selected.map((id) => (
          <Chip key={id} active tone={tone} onClick={() => onChange(selected.filter((x) => x !== id))} title="Remove">
            {byId.get(id)?.emoji} {byId.get(id)?.name ?? id} ✕
          </Chip>
        ))}
      </div>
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

export function PreferencesStep({ prefs, setPrefs, catalog, matchCount, total, onNext }: {
  prefs: Preferences; setPrefs: (p: Preferences) => void; catalog: Ingredient[]; matchCount: number; total: number; onNext: () => void
}) {
  const [custom, setCustom] = useState('')
  const set = <K extends keyof Preferences>(k: K, v: Preferences[K]) => setPrefs({ ...prefs, [k]: v })
  const addCustom = () => {
    const t = custom.trim()
    if (t.length >= 2 && !prefs.customAllergies.includes(t)) set('customAllergies', [...prefs.customAllergies, t])
    setCustom('')
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <SectionTitle hint="We'll only show meals that fit.">🥗 Diet</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {DIETS.map((d) => <Chip key={d.id} active={prefs.diet === d.id} onClick={() => set('diet', d.id)}>{d.emoji} {d.label}</Chip>)}
        </div>

        <div className="mt-6">
          <SectionTitle hint="Meals containing these are never shown.">⚠️ Allergies & intolerances</SectionTitle>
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
        </div>

        <div className="mt-6">
          <SectionTitle hint="Swipe deck shows these first.">🌍 Favourite cuisines</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {CUISINES.map((c) => <Chip key={c} tone="sky" active={prefs.cuisines.includes(c)} onClick={() => set('cuisines', toggle(prefs.cuisines, c))}>{c}</Chip>)}
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle hint="Recipes with these ingredients are skipped.">👎 Ingredients I dislike</SectionTitle>
        <IngredientPicker catalog={catalog} selected={prefs.dislikes} onChange={(v) => set('dislikes', v)} tone="berry" placeholder="Search ingredients… (e.g. mushrooms)" />

        <div className="mt-6">
          <SectionTitle hint="The planner uses these up first, and they're left off your shopping list.">🧊 Already in my fridge</SectionTitle>
          <IngredientPicker catalog={catalog} selected={prefs.atHome} onChange={(v) => set('atHome', v)} tone="sky" placeholder="Search ingredients… (e.g. spinach)" />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-sm font-bold">⏱ Max cooking time: {prefs.maxMinutes} min</span>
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
      </Card>

      <div className="flex flex-col items-center gap-2 md:col-span-2">
        <p className="text-sm font-semibold text-ink/70"><span className="text-berry">{matchCount}</span> of {total} meals match your preferences</p>
        <PrimaryButton onClick={onNext} disabled={matchCount === 0}>Start swiping →</PrimaryButton>
      </div>
    </div>
  )
}
