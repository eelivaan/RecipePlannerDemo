import { useMemo, useState } from 'react'
import type { Recipe } from '../types.ts'
import { defaultMixName, defaultPicks, mixRecipes, ROLES, type MixPicks } from '../lib/mix.ts'
import { Card, GhostButton, MetaPills, PrimaryButton, RecipeHero, SectionTitle } from './ui.tsx'

function MixPanel({ saved, onCreate }: { saved: Recipe[]; onCreate: (r: Recipe) => void }) {
  const originals = saved.filter((r) => !r.mixedFrom)
  const [aId, setA] = useState(originals[0]?.id ?? '')
  const [bId, setB] = useState(originals[1]?.id ?? '')
  const [picks, setPicks] = useState<MixPicks>(defaultPicks())
  const [name, setName] = useState('')
  const a = saved.find((r) => r.id === aId)
  const b = saved.find((r) => r.id === bId)
  const preview = useMemo(() => (a && b && a.id !== b.id ? mixRecipes(a, b, picks, name) : null), [a, b, picks, name])

  if (originals.length < 2) return <p className="text-sm text-ink/60">Save at least two meals to remix them.</p>

  const select = (value: string, set: (v: string) => void) => (
    <select value={value} onChange={(e) => { set(e.target.value); setName('') }} className="w-full rounded-full bg-berry-soft/60 px-3 py-2 text-sm font-semibold outline-none">
      {originals.map((r) => <option key={r.id} value={r.id}>{r.emoji} {r.title}</option>)}
    </select>
  )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div><span className="text-xs font-bold text-berry">Recipe A</span>{select(aId, setA)}</div>
        <div><span className="text-xs font-bold text-sky">Recipe B</span>{select(bId, setB)}</div>
      </div>
      {a && b && a.id === b.id && <p className="text-sm text-rose-600">Pick two different recipes.</p>}
      {a && b && a.id !== b.id && (
        <>
          <div className="space-y-1.5">
            {ROLES.map((role) => {
              const has = (r: Recipe) => r.ingredients.filter((i) => i.role === role.id).map((i) => i.emoji).join(' ') || '—'
              return (
                <div key={role.id} className="flex items-center gap-2 text-sm">
                  <span className="w-28 font-bold">{role.label}</span>
                  {(['a', 'b'] as const).map((side) => (
                    <button key={side} onClick={() => setPicks({ ...picks, [role.id]: side })}
                      className={`flex-1 truncate rounded-full px-3 py-1 text-left transition ${picks[role.id] === side ? (side === 'a' ? 'bg-berry text-white' : 'bg-sky text-white') : 'bg-gray-100 hover:bg-gray-200'}`}>
                      {has(side === 'a' ? a : b)}
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={defaultMixName(a, b)}
            className="w-full rounded-full bg-berry-soft/60 px-4 py-2 text-sm outline-none ring-berry/40 focus:ring-2" />
          {preview && (
            <div className="rounded-2xl bg-gradient-to-r from-berry-soft to-sky-soft p-3 text-sm">
              <div className="font-extrabold">{preview.emoji} {preview.title}</div>
              <div className="mt-1 text-ink/70">{preview.ingredients.filter((i) => !i.pantry).map((i) => `${i.emoji} ${i.name}`).join(' · ')}</div>
            </div>
          )}
          <PrimaryButton onClick={() => preview && onCreate(preview)}>✨ Save remix</PrimaryButton>
        </>
      )}
    </div>
  )
}

export function SavedStep({ saved, onRemove, onCreateMix, onPlan, onBack, onOpen }: {
  saved: Recipe[]; onRemove: (id: string) => void; onCreateMix: (r: Recipe) => void; onPlan: () => void; onBack: () => void; onOpen: (r: Recipe) => void
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-black">Saved meals ({saved.length})</h2>
          <GhostButton onClick={onBack}>← Keep swiping</GhostButton>
        </div>
        {saved.length === 0 ? (
          <Card className="text-center"><span className="text-5xl">🫶</span><p className="mt-2 text-ink/60">No saved meals yet. Swipe right on a few you like!</p></Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((r) => (
              <div key={r.id} className="animate-pop overflow-hidden rounded-3xl bg-white shadow-lg shadow-berry/10">
                <div className="relative">
                  <button type="button" onClick={() => onOpen(r)} aria-label={`Open ${r.title}`} className="block w-full"><RecipeHero recipe={r} size="sm" /></button>
                  {r.mixedFrom && <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">✨ Remix</span>}
                  {r.fromFridge && <span className="absolute left-2 top-2 rounded-full bg-sky px-2 py-0.5 text-xs font-bold text-white">🧊 From fridge</span>}
                  <button onClick={() => onRemove(r.id)} aria-label="Remove" className="absolute right-2 top-2 h-7 w-7 rounded-full bg-white/90 text-sm shadow">✕</button>
                </div>
                <div className="space-y-2 p-3">
                  <h3 className="font-extrabold leading-tight"><button type="button" onClick={() => onOpen(r)} className="text-left hover:text-berry">{r.title}</button></h3>
                  <MetaPills recipe={r} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-4">
        <Card>
          <SectionTitle hint="Take the base from one meal and the sauce from another.">✨ Mix two recipes</SectionTitle>
          <MixPanel key={saved.length} saved={saved} onCreate={onCreateMix} />
        </Card>
        <Card className="text-center">
          <p className="mb-3 text-sm text-ink/70">{saved.length < 3 ? 'Tip: save 3+ meals for a more varied week.' : 'Great choice! Let’s build your week.'}</p>
          <PrimaryButton onClick={onPlan} disabled={saved.length === 0}>📅 Generate 7-day plan</PrimaryButton>
        </Card>
      </div>
    </div>
  )
}
