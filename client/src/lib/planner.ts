import type { Ingredient, PlanDay, Preferences, Recipe } from '../types.ts'
import { keyIngredients } from './preferences.ts'

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/**
 * Greedy 7-day planner. Each day picks the liked meal that
 *  + shares the most ingredients with meals already in the plan,
 *  + uses ingredients the user already has at home,
 *  - adds the fewest brand-new ingredients to the basket,
 *  - repeats meals only after every liked meal is used (fewer than 7 liked → cook-once, eat-twice),
 *  - never puts the same meal on two consecutive days (when there's an alternative).
 * With more than 7 liked meals it keeps the 7 that share the most ingredients.
 * `jitter` adds a little randomness so "Regenerate" gives a different, still-efficient week.
 */
export function generatePlan(liked: Recipe[], prefs: Preferences, jitter = 0): PlanDay[] {
  if (liked.length === 0) return []
  const atHome = new Set(prefs.atHome)
  const inPlan = new Map<string, number>() // ingredient id -> times used
  const used = new Map<string, number>() // recipe id -> times planned
  const plan: PlanDay[] = []

  for (let d = 0; d < DAYS.length; d++) {
    // Variety first: only meals planned the fewest times so far are candidates (round-robin),
    // and never the same meal two days in a row when there is any alternative.
    const minUsed = Math.min(...liked.map((r) => used.get(r.id) ?? 0))
    let candidates = liked.filter((r) => (used.get(r.id) ?? 0) === minUsed)
    const prev = plan[d - 1]?.recipe.id
    if (candidates.length > 1) candidates = candidates.filter((r) => r.id !== prev)
    else if (candidates[0]?.id === prev && liked.length > 1) candidates = liked.filter((r) => r.id !== prev)

    let best: Recipe | null = null
    let bestScore = -Infinity
    for (const r of candidates) {
      const ings = [...keyIngredients(r)]
      const overlap = ings.filter((id) => inPlan.has(id)).length
      const fromHome = ings.filter((id) => atHome.has(id)).length
      const fresh = ings.filter((id) => !inPlan.has(id) && !atHome.has(id)).length
      // On day one there is nothing to overlap with, so prefer the meal that connects to most other liked meals.
      const connectivity = d === 0 ? liked.reduce((n, o) => n + (o.id === r.id ? 0 : ings.filter((id) => keyIngredients(o).has(id)).length), 0) : 0
      const score = overlap * 3 + fromHome * 2 - fresh + connectivity * 0.5 + r.rating * 0.1 + jitter * Math.random() * 4
      if (score > bestScore) {
        bestScore = score
        best = r
      }
    }
    const pick = best!
    plan.push({ day: DAYS[d], recipe: pick, repeat: used.has(pick.id) })
    used.set(pick.id, (used.get(pick.id) ?? 0) + 1)
    for (const id of keyIngredients(pick)) inPlan.set(id, (inPlan.get(id) ?? 0) + 1)
  }
  return plan
}

export interface IngredientUsage {
  ingredient: Ingredient
  /** Day indexes (0 = Mon) that use this ingredient */
  days: number[]
  /** Distinct recipes that use it */
  recipes: string[]
}

/** How each (non-staple) ingredient is spread across the week – the "reuse" view. */
export function ingredientUsage(plan: PlanDay[]): IngredientUsage[] {
  const map = new Map<string, IngredientUsage>()
  plan.forEach((p, dayIdx) => {
    for (const { qty: _q, role: _r, ...ing } of p.recipe.ingredients) {
      if (ing.pantry) continue
      const u = map.get(ing.id) ?? { ingredient: ing, days: [], recipes: [] }
      if (!u.days.includes(dayIdx)) u.days.push(dayIdx)
      if (!u.recipes.includes(p.recipe.title)) u.recipes.push(p.recipe.title)
      map.set(ing.id, u)
    }
  })
  return [...map.values()].sort((a, b) => b.recipes.length - a.recipes.length || b.days.length - a.days.length)
}
