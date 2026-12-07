import type { CartItem, Preferences, Recipe } from '../types.ts'
import { checkRecipe, shoppingNeeds, type FridgeLine } from '../lib/fridge.ts'
import { cartItemsFor } from '../lib/cart.ts'
import { recipeSteps, scaledQty, speechParts } from '../lib/speech.ts'
import { useSpeech } from '../hooks/useSpeech.ts'
import { MetaPills, Modal, RecipeHero } from './ui.tsx'

type Speech = ReturnType<typeof useSpeech>

function SpeechBar({ speech, parts }: { speech: Speech; parts: string[] }) {
  if (!speech.supported) return <p className="text-sm text-ink/60">🔇 Read-aloud isn't available in this browser.</p>
  const btn = 'rounded-full bg-white px-3 py-1.5 text-sm font-bold ring-1 ring-berry/20 transition hover:bg-berry-soft active:scale-95 disabled:opacity-40'
  const { status, current } = speech
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === 'idle' ? (
        <button onClick={() => speech.speak(parts)} className="rounded-full bg-berry px-4 py-1.5 text-sm font-extrabold text-white shadow-md shadow-berry/30 transition hover:bg-berry-dark active:scale-95">
          🔊 Read aloud
        </button>
      ) : (
        <>
          {status === 'speaking'
            ? <button onClick={speech.pause} className={btn}>⏸ Pause</button>
            : <button onClick={speech.resume} className={btn}>▶ Resume</button>}
          <button onClick={() => speech.speak(parts, (current ?? 0) + 1)} disabled={(current ?? 0) >= parts.length - 1} className={btn}>⏭ Next</button>
          <button onClick={speech.stop} className={btn}>⏹ Stop</button>
        </>
      )}
      <span className="text-xs font-semibold text-ink/60">
        {status === 'idle' || current === null
          ? 'Hands busy? Let the recipe read itself to you.'
          : current === 0 ? 'Reading the ingredients…' : `Reading step ${current} of ${parts.length - 1}…`}
      </span>
    </div>
  )
}

function FridgeBadge({ line }: { line: FridgeLine & { kind: 'have' | 'short' | 'missing' } }) {
  const { kind, have, toBuy, ingredient } = line
  if (kind === 'have') return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">✓ in fridge</span>
  if (kind === 'short') return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">have {have}, buy {toBuy} {ingredient.unit}</span>
  return <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">to buy</span>
}

export function RecipeModal({ recipe, prefs, saved, onToggleSave, onClose, onAddToCart }: {
  recipe: Recipe; prefs: Preferences; saved: boolean; onToggleSave: () => void; onClose: () => void; onAddToCart: (items: CartItem[]) => void
}) {
  const speech = useSpeech()
  const steps = recipeSteps(recipe)
  const parts = speechParts(recipe, prefs.people)
  const fridge = checkRecipe(recipe, prefs)
  const fridgeLines = new Map(
    (['have', 'short', 'missing'] as const).flatMap((kind) => fridge[kind].map((l) => [l.ingredient.id, { ...l, kind }] as const)),
  )
  const showFridge = prefs.atHome.length > 0
  const needs = shoppingNeeds(fridge)
  const active = 'bg-sky-soft ring-2 ring-sky'

  return (
    <Modal label={recipe.title} onClose={onClose}>
      <div className="relative">
        <RecipeHero recipe={recipe} />
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 h-9 w-9 rounded-full bg-white/90 text-lg shadow">✕</button>
      </div>

      <div className="space-y-5 p-5">
        <div className="space-y-2">
          <p className="text-sm text-ink/60">👩‍🍳 {recipe.author}</p>
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-black leading-tight">{recipe.title}</h2>
            <button onClick={onToggleSave}
              className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold transition ${saved ? 'bg-berry text-white' : 'bg-berry-soft text-berry hover:bg-berry hover:text-white'}`}>
              {saved ? '♥ Saved' : '♡ Save'}
            </button>
          </div>
          <MetaPills recipe={recipe} />
          <p className="text-sm text-ink/75">{recipe.description}</p>
        </div>

        <div className="rounded-2xl bg-berry-soft/60 p-3"><SpeechBar speech={speech} parts={parts} /></div>

        <section className={`rounded-2xl p-3 transition ${speech.current === 0 ? active : 'bg-gray-50'}`}>
          <h3 className="mb-2 font-extrabold">
            Ingredients <span className="text-sm font-semibold text-ink/50">· for {prefs.people} {prefs.people === 1 ? 'person' : 'people'}</span>
          </h3>
          <ul className="space-y-1.5 text-sm">
            {recipe.ingredients.map((l) => {
              const line = fridgeLines.get(l.id)
              return (
                <li key={l.id} className="flex items-center gap-2">
                  <span className="text-lg">{l.emoji}</span>
                  <span className="flex-1 font-semibold">{l.name}</span>
                  {l.pantry ? <span className="text-[11px] text-ink/40">staple</span> : showFridge && line && <FridgeBadge line={line} />}
                  <span className="w-20 text-right font-bold">{scaledQty(l, recipe, prefs.people)} <span className="text-xs font-semibold text-ink/50">{l.unit}</span></span>
                </li>
              )
            })}
          </ul>
          {needs.length > 0 && (
            <button onClick={() => onAddToCart(cartItemsFor(needs))} className="mt-3 rounded-full bg-sky px-4 py-1.5 text-sm font-extrabold text-white shadow-md shadow-sky/30 transition hover:brightness-95 active:scale-95">
              🛒 Add {needs.length} {showFridge ? 'missing ' : ''}ingredient{needs.length === 1 ? '' : 's'} to cart
            </button>
          )}
        </section>

        <section>
          <h3 className="mb-2 font-extrabold">Steps</h3>
          <ol className="space-y-2">
            {steps.map((step, k) => (
              <li key={k} className={`flex items-start gap-3 rounded-2xl p-3 text-sm transition ${speech.current === k + 1 ? active : 'bg-gray-50'}`}>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-berry text-xs font-black text-white">{k + 1}</span>
                <span className="flex-1 pt-0.5">{step}</span>
                {speech.supported && (
                  <button onClick={() => speech.speak(parts, k + 1)} aria-label={`Read aloud from step ${k + 1}`} title="Read aloud from this step"
                    className="h-7 w-7 shrink-0 rounded-full transition hover:bg-white">🔊</button>
                )}
              </li>
            ))}
          </ol>
          {!recipe.steps?.length && <p className="mt-2 text-xs text-ink/50">This is your own recipe, so these are general steps based on its ingredients.</p>}
        </section>
      </div>
    </Modal>
  )
}
