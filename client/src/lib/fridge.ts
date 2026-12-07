import type { Ingredient, IngredientRole, Preferences, Recipe, RecipeIngredient } from '../types.ts'
import { ROLES } from './mix.ts'
import { fridgeAmount, fridgeIngredientsUsed } from './preferences.ts'
import { roundQty } from './shopping.ts'

type FridgePrefs = Pick<Preferences, 'atHome' | 'atHomeQty' | 'people'>

export interface FridgeLine {
  ingredient: RecipeIngredient
  /** Amount the recipe needs for `people`, rounded for the kitchen */
  need: number
  /** Amount in the fridge: 0 = none, Infinity = in the fridge but amount not tracked */
  have: number
  /** What you'd still have to buy (0 = covered) */
  toBuy: number
}

export interface FridgeMatch {
  recipe: Recipe
  /** Fully covered by the fridge */
  have: FridgeLine[]
  /** In the fridge, but not enough of it */
  short: FridgeLine[]
  /** Not in the fridge at all */
  missing: FridgeLine[]
}

/** The fridge ingredients the recipe filter looks for: ones you have some of, minus pantry staples. */
export const fridgeFilterIngredients = (prefs: Pick<Preferences, 'atHome' | 'atHomeQty'>, catalog: Ingredient[]): Ingredient[] =>
  catalog.filter((i) => !i.pantry && fridgeAmount(prefs, i.id) > 0)

/** With the filter on, a recipe must use at least one of your fridge ingredients. */
export const passesFridgeFilter = (recipe: Recipe, prefs: Pick<Preferences, 'atHome' | 'atHomeQty'>, filterOn: boolean) =>
  !filterOn || fridgeIngredientsUsed(recipe, prefs).length > 0

/** Everything a recipe still needs from the shop: what you're short of plus what's missing. */
export const shoppingNeeds = (m: FridgeMatch) => [...m.short, ...m.missing]

/**
 * Compare one recipe, scaled to the number of people, with the fridge. Pantry staples (oil, salt,
 * spices…) count as always available, so they're left out. Fridge items without an amount count as enough.
 */
export function checkRecipe(recipe: Recipe, prefs: FridgePrefs): FridgeMatch {
  const scale = prefs.people / recipe.servings
  const lines = recipe.ingredients
    .filter((i) => !i.pantry)
    .map((ingredient): FridgeLine => {
      const need = ingredient.qty * scale
      const have = fridgeAmount(prefs, ingredient.id)
      const covered = have >= need - 1e-9
      return { ingredient, need: roundQty(need, ingredient.unit), have, toBuy: covered ? 0 : roundQty(need - have, ingredient.unit) }
    })
  return {
    recipe,
    have: lines.filter((l) => l.toBuy === 0),
    short: lines.filter((l) => l.toBuy > 0 && l.have > 0),
    missing: lines.filter((l) => l.have === 0),
  }
}

/**
 * How well each recipe fits what's in the fridge. Recipes that use nothing from the fridge are dropped.
 * Order: fewest things to buy first, then most fridge items used, then rating.
 */
export function fridgeMatches(recipes: Recipe[], prefs: FridgePrefs): FridgeMatch[] {
  const used = (m: FridgeMatch) => m.have.length + m.short.length
  return recipes
    .map((r) => checkRecipe(r, prefs))
    .filter((m) => used(m) > 0)
    .sort((a, b) => shoppingNeeds(a).length - shoppingNeeds(b).length || used(b) - used(a) || b.recipe.rating - a.recipe.rating)
}

const ROLE_ORDER = ROLES.map((r) => r.id)

/** The role and per-serving amount an ingredient most often has in the existing recipes. */
function usualUse(id: string, recipes: Recipe[]): { role: IngredientRole; perServing: number } {
  const lines = recipes.flatMap((r) =>
    r.ingredients.filter((i) => i.id === id).map((i) => ({ role: i.role, perServing: i.qty / r.servings })),
  )
  if (lines.length === 0) return { role: 'veg', perServing: 0.5 }
  const count = (role: IngredientRole) => lines.filter((l) => l.role === role).length
  const role = ROLE_ORDER.reduce((best, r) => (count(r) > count(best) ? r : best))
  const amounts = lines.filter((l) => l.role === role).map((l) => l.perServing)
  return { role, perServing: amounts.reduce((a, b) => a + b, 0) / amounts.length }
}

/** Rough cooking time: a little longer for every extra ingredient. */
export const estimateMinutes = (count: number) => Math.max(10, Math.round((5 + count * 4) / 5) * 5)

export const defaultFridgeName = (ingredients: Ingredient[]) =>
  ingredients.length ? `${ingredients.slice(0, 2).map((i) => i.name).join(' & ')} fridge bowl` : 'Fridge bowl'

/**
 * Turn a handful of fridge ingredients into a recipe for `servings` people. Each ingredient gets the
 * role and amount it usually has in the catalog's recipes, capped at what's in the fridge (`have`),
 * so the result is always cookable with what you have. Cuisine comes from the most similar recipe.
 */
export function createFridgeRecipe(
  picked: Ingredient[],
  recipes: Recipe[],
  opts: { title?: string; minutes: number; servings: number; have?: Record<string, number> },
): Recipe {
  const ingredients: RecipeIngredient[] = picked
    .map((ing) => {
      const { role, perServing } = usualUse(ing.id, recipes)
      const usual = perServing * opts.servings
      const have = opts.have?.[ing.id]
      return { ...ing, role, qty: have !== undefined && have < usual ? have : roundQty(usual, ing.unit) }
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
    servings: opts.servings,
    author: 'You',
    rating,
    ingredients,
    fromFridge: true,
  }
}
