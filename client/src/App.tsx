import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Preferences, Recipe } from './types.ts'
import { dataSourceLabel, recipeRepository } from './api/recipeRepository.ts'
import { usePersistentState } from './hooks/usePersistentState.ts'
import { useCart } from './hooks/useCart.ts'
import { DEFAULT_PREFERENCES, ingredientCatalog, isAllowed, sortDeck } from './lib/preferences.ts'
import { generatePlan } from './lib/planner.ts'
import { buildShoppingList } from './lib/shopping.ts'
import { fridgeFilterIngredients, fridgeMatches, passesFridgeFilter, shoppingNeeds } from './lib/fridge.ts'
import { PreferencesStep } from './components/PreferencesStep.tsx'
import { FridgeStep } from './components/FridgeStep.tsx'
import { SwipeDeck } from './components/SwipeDeck.tsx'
import { SavedStep } from './components/SavedStep.tsx'
import { PlanStep } from './components/PlanStep.tsx'
import { ShoppingStep } from './components/ShoppingStep.tsx'
import { RecipeModal } from './components/RecipeModal.tsx'
import { CartPanel } from './components/CartPanel.tsx'
import { FridgeFilterSwitch } from './components/FridgeFilterSwitch.tsx'

const STEPS = [
  { id: 'prefs', label: 'Preferences', emoji: '⚙️' },
  { id: 'fridge', label: 'Fridge', emoji: '🧊' },
  { id: 'swipe', label: 'Swipe', emoji: '💘' },
  { id: 'saved', label: 'Saved & Mix', emoji: '🔖' },
  { id: 'plan', label: 'Week plan', emoji: '📅' },
  { id: 'shop', label: 'Shopping', emoji: '🛒' },
] as const
type Step = (typeof STEPS)[number]['id']

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [step, setStep] = usePersistentState<Step>('tastyly.step', 'prefs')
  const [storedPrefs, setPrefs] = usePersistentState<Preferences>('tastyly.prefs', DEFAULT_PREFERENCES)
  // Saves from older versions lack newer fields (like fridge amounts), so fill those in from the defaults
  const prefs = useMemo(() => ({ ...DEFAULT_PREFERENCES, ...storedPrefs }), [storedPrefs])
  const [likedIds, setLikedIds] = usePersistentState<string[]>('tastyly.liked', [])
  const [skippedIds, setSkippedIds] = usePersistentState<string[]>('tastyly.skipped', [])
  // Recipes the user made: remixes and fridge creations (storage key predates fridge recipes)
  const [myRecipes, setMyRecipes] = usePersistentState<Recipe[]>('tastyly.mixes', [])
  const [planIds, setPlanIds] = usePersistentState<string[]>('tastyly.plan', [])
  const [checked, setChecked] = usePersistentState<string[]>('tastyly.checked', [])
  const [openId, setOpenId] = useState<string | null>(null) // recipe shown in the details dialog
  const cart = useCart()

  useEffect(() => {
    recipeRepository.listRecipes().then(setRecipes).catch((e: Error) => setLoadError(e.message))
  }, [])

  const all = useMemo(() => [...recipes, ...myRecipes], [recipes, myRecipes])
  const byId = useMemo(() => new Map(all.map((r) => [r.id, r])), [all])
  const catalog = useMemo(() => ingredientCatalog(recipes), [recipes])
  // Fridge filter: with ingredients in the fridge, only show meals that use at least one of them
  const fridgeFilterIngs = useMemo(() => fridgeFilterIngredients(prefs, catalog), [prefs, catalog])
  const fridgeFilterOn = prefs.fridgeFilter && fridgeFilterIngs.length > 0
  const setFridgeFilter = (on: boolean) => setPrefs({ ...prefs, fridgeFilter: on })
  const allowed = useMemo(
    () => recipes.filter((r) => isAllowed(r, prefs) && passesFridgeFilter(r, prefs, fridgeFilterOn)),
    [recipes, prefs, fridgeFilterOn],
  )
  // Saved meals that still fit the current preferences (changing allergies hides conflicting ones)
  const saved = useMemo(() => likedIds.map((id) => byId.get(id)).filter((r): r is Recipe => !!r && isAllowed(r, prefs)), [likedIds, byId, prefs])
  const deck = useMemo(
    () => sortDeck(allowed.filter((r) => !likedIds.includes(r.id) && !skippedIds.includes(r.id)), prefs, saved),
    [allowed, likedIds, skippedIds, prefs, saved],
  )

  const plan = useMemo(() => {
    const recipesInPlan = planIds.map((id) => byId.get(id)).filter((r): r is Recipe => !!r)
    return recipesInPlan.map((recipe, i) => ({ day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], recipe, repeat: recipesInPlan.slice(0, i).some((r) => r.id === recipe.id) }))
  }, [planIds, byId])
  const shopping = useMemo(() => buildShoppingList(plan, prefs), [plan, prefs])
  const fridge = useMemo(() => fridgeMatches(all.filter((r) => isAllowed(r, prefs)), prefs), [all, prefs])
  const openRecipe = openId ? byId.get(openId) : undefined
  const open = (r: Recipe) => setOpenId(r.id)
  const closeRecipe = useCallback(() => setOpenId(null), [])
  const cookNowCount = fridge.filter((m) => shoppingNeeds(m).length === 0).length

  const addMyRecipe = (r: Recipe) => { setMyRecipes((m) => [...m, r]); setLikedIds((ids) => [...ids, r.id]) }
  const toggleLiked = (id: string) => setLikedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const makePlan = useCallback((jitter = 0) => {
    setPlanIds(generatePlan(saved, prefs, jitter).map((d) => d.recipe.id))
    setChecked([])
    setStep('plan')
  }, [saved, prefs, setPlanIds, setChecked, setStep])

  const reset = () => {
    if (!confirm('Start over? This clears your preferences, swipes and plan.')) return
    setPrefs(DEFAULT_PREFERENCES); setLikedIds([]); setSkippedIds([]); setMyRecipes([]); setPlanIds([]); setChecked([]); setStep('prefs')
  }

  const go = (s: Step) => {
    if (s === 'plan' && plan.length === 0) return makePlan()
    setStep(s)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-lg shadow-berry/20 ring-2 ring-berry-soft">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="h-12 w-12" />
          </span>
          <div>
            <h1 className="text-3xl font-black italic tracking-tight text-berry">Tastyly</h1>
            <p className="text-xs font-semibold text-ink/60">Swipe meals you love → get a week of dinners + one smart shopping list</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button onClick={cart.open} className="rounded-full bg-sky px-3 py-1 font-bold text-white shadow-md shadow-sky/30 transition hover:brightness-95">
            🛒 {cart.connected ? `Cart · ${cart.items.length}` : 'Connect cart'}
          </button>
          <span className="rounded-full bg-white/80 px-3 py-1 font-semibold text-ink/60 ring-1 ring-berry/10">📦 {dataSourceLabel}</span>
          <button onClick={reset} className="rounded-full bg-white/80 px-3 py-1 font-semibold text-ink/60 ring-1 ring-berry/10 hover:text-berry">↺ Start over</button>
        </div>
      </header>

      <nav className="mb-6 flex gap-1.5 overflow-x-auto rounded-full bg-white/70 p-1.5 shadow-inner ring-1 ring-white">
        {STEPS.map((s, i) => {
          const active = step === s.id
          const disabled = (s.id === 'plan' || s.id === 'shop') && saved.length === 0
          const badge = s.id === 'saved' ? saved.length : s.id === 'swipe' ? deck.length : s.id === 'fridge' ? cookNowCount : null
          return (
            <button key={s.id} disabled={disabled} onClick={() => go(s.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold transition disabled:opacity-35 ${
                active ? 'bg-berry text-white shadow-md shadow-berry/30' : 'text-ink/70 hover:bg-berry-soft'}`}>
              <span className="hidden sm:inline text-xs opacity-60">{i + 1}</span> {s.emoji} {s.label}
              {badge !== null && badge > 0 && <span className={`rounded-full px-1.5 text-[11px] ${active ? 'bg-white/25' : 'bg-berry-soft text-berry'}`}>{badge}</span>}
            </button>
          )
        })}
      </nav>

      {loadError && <p className="mb-4 rounded-2xl bg-rose-100 p-4 text-rose-700">Couldn't load recipes: {loadError}</p>}
      {recipes.length === 0 && !loadError ? (
        <p className="py-20 text-center text-ink/50">Loading tasty things… 🍳</p>
      ) : (
        <main>
          {step === 'prefs' && (
            <PreferencesStep prefs={prefs} setPrefs={setPrefs} catalog={catalog} matchCount={allowed.length} total={recipes.length} onNext={() => setStep('swipe')}
              fridgeFilter={fridgeFilterIngs.length > 0 && <FridgeFilterSwitch on={prefs.fridgeFilter} ingredients={fridgeFilterIngs} onChange={setFridgeFilter} />}
              fridgeFilterOn={fridgeFilterOn} />
          )}
          {step === 'fridge' && (
            <FridgeStep prefs={prefs} setPrefs={setPrefs} catalog={catalog} recipes={recipes} matches={fridge}
              likedIds={likedIds} onToggleSave={toggleLiked} onCreate={addMyRecipe} onOpen={open} onAddToCart={cart.add} />
          )}
          {step === 'swipe' && fridgeFilterIngs.length > 0 && (
            <div className="mx-auto mb-4 max-w-md"><FridgeFilterSwitch on={prefs.fridgeFilter} ingredients={fridgeFilterIngs} onChange={setFridgeFilter} /></div>
          )}
          {step === 'swipe' && (
            <SwipeDeck deck={deck} saved={saved} skippedCount={skippedIds.length}
              onLike={(r) => setLikedIds((ids) => (ids.includes(r.id) ? ids : [...ids, r.id]))}
              onSkip={(r) => setSkippedIds((ids) => (ids.includes(r.id) ? ids : [...ids, r.id]))}
              onResetSkipped={() => setSkippedIds([])}
              onDone={() => setStep('saved')} onOpen={open} paused={!!openRecipe || cart.isOpen} />
          )}
          {step === 'saved' && (
            <SavedStep saved={saved}
              onRemove={(id) => setLikedIds((ids) => ids.filter((x) => x !== id))}
              onCreateMix={addMyRecipe}
              onPlan={() => makePlan()} onBack={() => setStep('swipe')} onOpen={open} />
          )}
          {step === 'plan' && <PlanStep plan={plan} prefs={prefs} onRegenerate={() => makePlan(1)} onShopping={() => setStep('shop')} onOpen={open} />}
          {step === 'shop' && <ShoppingStep items={shopping} checked={checked} setChecked={setChecked} onBack={() => setStep('plan')} onAddToCart={cart.add} />}
        </main>
      )}

      <footer className="mt-12 text-center text-xs text-ink/40">
        Recipe photos from <a href="https://www.themealdb.com" target="_blank" rel="noreferrer" className="underline hover:text-berry">TheMealDB</a>
      </footer>

      {openRecipe && (
        <RecipeModal key={openRecipe.id} recipe={openRecipe} prefs={prefs} saved={likedIds.includes(openRecipe.id)}
          onToggleSave={() => toggleLiked(openRecipe.id)} onClose={closeRecipe} onAddToCart={cart.add} />
      )}
      {cart.isOpen && <CartPanel cart={cart} />}
      {cart.notice && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
          <div role="status" className="animate-pop rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white shadow-xl">{cart.notice}</div>
        </div>
      )}
    </div>
  )
}
