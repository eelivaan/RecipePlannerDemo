import { useState } from 'react'
import type { Ingredient, Preferences, Recipe } from '../types.ts'
import { createFridgeRecipe, defaultFridgeName, estimateMinutes, type FridgeMatch } from '../lib/fridge.ts'
import { recipeConflicts } from '../lib/preferences.ts'
import { IngredientPicker } from './PreferencesStep.tsx'
import { Card, Chip, MetaPills, PrimaryButton, RecipeHero, SectionTitle } from './ui.tsx'

function MatchCard({ match, saved, onToggleSave }: { match: FridgeMatch; saved: boolean; onToggleSave: () => void }) {
  const { recipe, have, missing } = match
  return (
    <div className="animate-pop overflow-hidden rounded-3xl bg-white shadow-lg shadow-berry/10">
      <div className="relative">
        <RecipeHero recipe={recipe} size="sm" />
        {recipe.fromFridge && <span className="absolute left-2 top-2 rounded-full bg-sky px-2 py-0.5 text-xs font-bold text-white">🧊 Your recipe</span>}
        {recipe.mixedFrom && <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">✨ Remix</span>}
      </div>
      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-extrabold leading-tight">{recipe.title}</h3>
          <button onClick={onToggleSave} title={saved ? 'Remove from saved meals' : 'Save for your week plan'}
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold transition ${saved ? 'bg-berry text-white' : 'bg-berry-soft text-berry hover:bg-berry hover:text-white'}`}>
            {saved ? '♥ Saved' : '♡ Save'}
          </button>
        </div>
        <MetaPills recipe={recipe} />
        <div className="flex flex-wrap gap-1 text-xs">
          {have.map((i) => <span key={i.id} className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">✓ {i.emoji} {i.name}</span>)}
          {missing.map((i) => <span key={i.id} title="Not in your fridge" className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">+ {i.emoji} {i.name}</span>)}
        </div>
      </div>
    </div>
  )
}

function CreatePanel({ fridge, recipes, prefs, onCreate }: {
  fridge: Ingredient[]; recipes: Recipe[]; prefs: Preferences; onCreate: (r: Recipe) => void
}) {
  const [picked, setPicked] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [minutes, setMinutes] = useState<number | null>(null) // null = estimate from ingredient count
  const [justSaved, setJustSaved] = useState<string | null>(null)

  if (fridge.length < 2) return <p className="text-sm text-ink/60">Add at least two ingredients to your fridge to create a recipe.</p>

  // Only ingredients still in the fridge count, so removing one above drops it here too
  const chosen = fridge.filter((i) => picked.includes(i.id))
  const autoMinutes = Math.min(estimateMinutes(chosen.length), prefs.maxMinutes)
  const preview = chosen.length >= 2 ? createFridgeRecipe(chosen, recipes, { title, minutes: minutes ?? autoMinutes }) : null
  const conflicts = preview ? recipeConflicts(preview, prefs) : []
  const allPicked = chosen.length === fridge.length

  const togglePick = (id: string) => {
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])
    setJustSaved(null)
  }
  const save = () => {
    if (!preview || conflicts.length) return
    onCreate(preview)
    setJustSaved(preview.title)
    setPicked([]); setTitle(''); setMinutes(null)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {fridge.map((i) => <Chip key={i.id} tone="sky" active={picked.includes(i.id)} onClick={() => togglePick(i.id)}>{i.emoji} {i.name}</Chip>)}
      </div>
      <button className="text-xs font-bold text-sky underline" onClick={() => { setPicked(allPicked ? [] : fridge.map((i) => i.id)); setJustSaved(null) }}>
        {allPicked ? 'Clear selection' : 'Use everything'}
      </button>

      {preview ? (
        <>
          <div className="flex gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={defaultFridgeName(preview.ingredients)}
              className="min-w-0 flex-1 rounded-full bg-berry-soft/60 px-4 py-2 text-sm outline-none ring-berry/40 focus:ring-2" />
            <label className="flex items-center gap-1 rounded-full bg-berry-soft/60 px-3 text-sm font-semibold" title="Cooking time">
              ⏱
              <input type="number" min={5} max={180} step={5} value={minutes ?? autoMinutes}
                onChange={(e) => setMinutes(Math.min(180, Math.max(5, Number(e.target.value) || 5)))}
                className="w-11 bg-transparent text-right outline-none" />
              min
            </label>
          </div>
          <div className="rounded-2xl bg-gradient-to-r from-sky-soft to-berry-soft p-3 text-sm">
            <div className="font-extrabold">{preview.emoji} {preview.title}</div>
            <ul className="mt-1.5 space-y-0.5 text-ink/75">
              {preview.ingredients.map((i) => (
                <li key={i.id} className="flex justify-between gap-2">
                  <span>{i.emoji} {i.name}</span>
                  <span className="font-semibold">{i.qty} {i.unit}</span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-xs text-ink/50">Amounts for 2 servings, based on how other recipes use each ingredient.</p>
          </div>
          {conflicts.length > 0 && <p className="text-sm text-rose-600">Doesn't fit your preferences: {conflicts.join('; ')}.</p>}
          <PrimaryButton onClick={save} disabled={conflicts.length > 0}>✨ Save recipe</PrimaryButton>
        </>
      ) : (
        <p className="text-sm text-ink/60">Pick at least two ingredients.</p>
      )}
      {justSaved && <p className="text-sm font-semibold text-emerald-600">✔ Saved “{justSaved}”. It's in Saved & Mix and can go into your week plan.</p>}
    </div>
  )
}

export function FridgeStep({ prefs, setPrefs, catalog, recipes, matches, likedIds, onToggleSave, onCreate }: {
  prefs: Preferences
  setPrefs: (p: Preferences) => void
  catalog: Ingredient[]
  /** Catalog recipes, used to work out roles and amounts for new fridge recipes */
  recipes: Recipe[]
  matches: FridgeMatch[]
  likedIds: string[]
  onToggleSave: (id: string) => void
  onCreate: (r: Recipe) => void
}) {
  const byId = new Map(catalog.map((i) => [i.id, i]))
  const fridge = prefs.atHome.map((id) => byId.get(id)).filter((i): i is Ingredient => !!i)
  const cookNow = matches.filter((m) => m.missing.length === 0)
  const almost = matches.filter((m) => m.missing.length > 0 && m.missing.length <= 2)
  const grid = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3'
  const card = (m: FridgeMatch) => (
    <MatchCard key={m.recipe.id} match={m} saved={likedIds.includes(m.recipe.id)} onToggleSave={() => onToggleSave(m.recipe.id)} />
  )

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <div className="space-y-4">
        <Card>
          <SectionTitle hint="The same list as in Preferences. Oil, salt and spices are assumed.">🧊 What's in my fridge</SectionTitle>
          <IngredientPicker catalog={catalog} selected={prefs.atHome} onChange={(v) => setPrefs({ ...prefs, atHome: v })}
            tone="sky" placeholder="Search ingredients… (e.g. eggs)" />
        </Card>
        <Card>
          <SectionTitle hint="Pick ingredients from your fridge and we'll turn them into a recipe.">✨ Create from my fridge</SectionTitle>
          <CreatePanel fridge={fridge} recipes={recipes} prefs={prefs} onCreate={onCreate} />
        </Card>
      </div>

      <div className="space-y-6">
        <section>
          <h2 className="text-xl font-black">✅ Cook now ({cookNow.length})</h2>
          <p className="mb-3 text-sm text-ink/60">Uses only what's in your fridge, plus pantry staples.</p>
          {fridge.length === 0 ? (
            <Card className="text-center"><span className="text-5xl">🧊</span><p className="mt-2 text-ink/60">Add what's in your fridge to see what you can cook right now.</p></Card>
          ) : cookNow.length === 0 ? (
            <Card className="text-center text-sm text-ink/60">Nothing you can make with only these yet. Add more ingredients, check the near misses below, or create your own recipe.</Card>
          ) : (
            <div className={grid}>{cookNow.map(card)}</div>
          )}
        </section>

        {almost.length > 0 && (
          <section>
            <h2 className="text-xl font-black">🛒 Almost there ({almost.length})</h2>
            <p className="mb-3 text-sm text-ink/60">Missing just one or two ingredients, shown in red.</p>
            <div className={grid}>{almost.map(card)}</div>
          </section>
        )}
      </div>
    </div>
  )
}
