import type { Ingredient, IngredientRole, Recipe, RecipeIngredient } from '../types.ts'
import { ROLES } from './mix.ts'
import { roundQty } from './shopping.ts'

export interface FridgeMatch {
  recipe: Recipe
  /** Ingredients you already have */
  have: RecipeIngredient[]
  /** Ingredients you would still need to buy */
  missing: RecipeIngredient[]
}

/**
 * How well each recipe fits what's in the fridge. Pantry staples (oil, salt, spices…) count as
 * always available, so they're in neither list. Recipes that use nothing from the fridge are dropped.
 * Order: fewest missing first, then most fridge items used, then rating.
 */
export function fridgeMatches(recipes: Recipe[], atHome: string[]): FridgeMatch[] {
  const home = new Set(atHome)
  return recipes
    .map((recipe) => {
      const key = recipe.ingredients.filter((i) => !i.pantry)
      return { recipe, have: key.filter((i) => home.has(i.id)), missing: key.filter((i) => !home.has(i.id)) }
    })
    .filter((m) => m.have.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length || b.have.length - a.have.length || b.recipe.rating - a.recipe.rating)
}

const SERVINGS = 2
const ROLE_ORDER = ROLES.map((r) => r.id)

/** The role and amount (per 2 servings) an ingredient most often has in the existing recipes. */
function usualUse(id: string, recipes: Recipe[]): { role: IngredientRole; qty: number } {
  const lines = recipes.flatMap((r) =>
    r.ingredients.filter((i) => i.id === id).map((i) => ({ role: i.role, qty: (i.qty * SERVINGS) / r.servings })),
  )
  if (lines.length === 0) return { role: 'veg', qty: 1 }
  const count = (role: IngredientRole) => lines.filter((l) => l.role === role).length
  const role = ROLE_ORDER.reduce((best, r) => (count(r) > count(best) ? r : best))
  const qtys = lines.filter((l) => l.role === role).map((l) => l.qty)
  return { role, qty: qtys.reduce((a, b) => a + b, 0) / qtys.length }
}

/** Rough cooking time: a little longer for every extra ingredient. */
export const estimateMinutes = (count: number) => Math.max(10, Math.round((5 + count * 4) / 5) * 5)

export const defaultFridgeName = (ingredients: Ingredient[]) =>
  ingredients.length ? `${ingredients.slice(0, 2).map((i) => i.name).join(' & ')} fridge bowl` : 'Fridge bowl'

/**
 * Turn a handful of fridge ingredients into a recipe. Each ingredient gets the role and amount it
 * usually has in the catalog's recipes; cuisine comes from the recipe that shares the most of them.
 */
export function createFridgeRecipe(picked: Ingredient[], recipes: Recipe[], opts: { title?: string; minutes: number }): Recipe {
  const ingredients: RecipeIngredient[] = picked
    .map((ing) => {
      const { role, qty } = usualUse(ing.id, recipes)
      return { ...ing, role, qty: roundQty(qty, ing.unit) }
    })
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role))

  const ids = new Set(picked.map((i) => i.id))
  const overlap = (r: Recipe) => r.ingredients.filter((i) => !i.pantry && ids.has(i.id)).length
  const related = recipes.filter((r) => overlap(r) > 0)
  const closest = related.reduce<Recipe | undefined>((best, r) => (!best || overlap(r) > overlap(best) ? r : best), undefined)
  // Like remixes, borrow a rating from the recipes this one resembles
  const rating = related.length ? Math.round((related.reduce((s, r) => s + r.rating, 0) / related.length) * 10) / 10 : 4.5
  const lead = ingredients.find((i) => i.role === 'protein') ?? ingredients[0]

  return {
    id: `fridge-${Date.now().toString(36)}`,
    title: opts.title?.trim() || defaultFridgeName(ingredients),
    emoji: lead?.emoji ?? '🧊',
    description: `Made from what's in your fridge: ${ingredients.map((i) => i.name).join(', ')}.`,
    cuisine: closest?.cuisine ?? 'Mediterranean',
    minutes: opts.minutes,
    difficulty: 'Easy',
    servings: SERVINGS,
    author: 'You',
    rating,
    ingredients,
    fromFridge: true,
  }
}
