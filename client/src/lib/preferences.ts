import type { Allergen, Cuisine, Diet, Ingredient, Preferences, Recipe } from '../types.ts'

export const ALLERGENS: { id: Allergen; label: string; emoji: string }[] = [
  { id: 'gluten', label: 'Gluten', emoji: '🌾' },
  { id: 'dairy', label: 'Dairy', emoji: '🥛' },
  { id: 'egg', label: 'Eggs', emoji: '🥚' },
  { id: 'nuts', label: 'Tree nuts', emoji: '🌰' },
  { id: 'peanuts', label: 'Peanuts', emoji: '🥜' },
  { id: 'fish', label: 'Fish', emoji: '🐟' },
  { id: 'shellfish', label: 'Shellfish', emoji: '🦐' },
  { id: 'soy', label: 'Soy', emoji: '🫘' },
  { id: 'sesame', label: 'Sesame', emoji: '⚪' },
]

export const DIETS: { id: Diet; label: string; emoji: string }[] = [
  { id: 'none', label: 'Everything', emoji: '🍽️' },
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥕' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱' },
  { id: 'pescatarian', label: 'Pescatarian', emoji: '🐟' },
]

export const CUISINES: Cuisine[] = ['Italian', 'Asian', 'Mexican', 'Mediterranean', 'Indian', 'Nordic']

export const DEFAULT_PREFERENCES: Preferences = {
  diet: 'none',
  allergies: [],
  customAllergies: [],
  dislikes: [],
  atHome: [],
  atHomeQty: {},
  fridgeFilter: true,
  cuisines: [],
  maxMinutes: 60,
  people: 2,
}

/** Returns human-readable reasons why a recipe doesn't fit; empty array = allowed. */
export function recipeConflicts(recipe: Recipe, prefs: Preferences): string[] {
  const reasons: string[] = []
  for (const ing of recipe.ingredients) {
    if (prefs.diet === 'vegan' && ing.animal) reasons.push(`${ing.name} isn't vegan`)
    if (prefs.diet === 'vegetarian' && (ing.animal === 'meat' || ing.animal === 'fish')) reasons.push(`${ing.name} isn't vegetarian`)
    if (prefs.diet === 'pescatarian' && ing.animal === 'meat') reasons.push(`${ing.name} isn't pescatarian`)
    const allergen = ing.allergens.find((a) => prefs.allergies.includes(a))
    if (allergen) reasons.push(`${ing.name} contains ${allergen}`)
    const custom = prefs.customAllergies.find((term) => ing.name.toLowerCase().includes(term.toLowerCase()))
    if (custom) reasons.push(`${ing.name} matches "${custom}"`)
    if (prefs.dislikes.includes(ing.id)) reasons.push(`you dislike ${ing.name}`)
  }
  if (recipe.minutes > prefs.maxMinutes) reasons.push(`takes ${recipe.minutes} min`)
  return reasons
}

/** How much of an ingredient is at home: 0 = none, Infinity = in the fridge but amount not tracked. */
export function fridgeAmount(prefs: Pick<Preferences, 'atHome' | 'atHomeQty'>, id: string): number {
  if (!prefs.atHome.includes(id)) return 0
  return prefs.atHomeQty?.[id] ?? Infinity
}

export const isAllowed = (recipe: Recipe, prefs: Preferences) => recipeConflicts(recipe, prefs).length === 0

/** Unique ingredient list derived from recipes (works for mock and API data alike). */
export function ingredientCatalog(recipes: Recipe[]): Ingredient[] {
  const map = new Map<string, Ingredient>()
  for (const r of recipes) for (const { qty: _q, role: _r, ...ing } of r.ingredients) map.set(ing.id, ing)
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

/** Non-staple ingredient ids – what actually ends up in the basket. */
export const keyIngredients = (r: Recipe) => new Set(r.ingredients.filter((i) => !i.pantry).map((i) => i.id))

/** Ingredients a candidate shares with already-saved meals (drives the "reuses X" hint). */
export function sharedWith(recipe: Recipe, saved: Recipe[]): string[] {
  const savedIds = new Set(saved.flatMap((r) => [...keyIngredients(r)]))
  return recipe.ingredients.filter((i) => !i.pantry && savedIds.has(i.id)).map((i) => i.name)
}

/** Fridge ingredients a recipe uses (pantry staples don't count: everyone has those). */
export const fridgeIngredientsUsed = (recipe: Recipe, prefs: Pick<Preferences, 'atHome' | 'atHomeQty'>) =>
  recipe.ingredients.filter((i) => !i.pantry && fridgeAmount(prefs, i.id) > 0)

/** Deck order: preferred cuisines first, then meals using your fridge, then ones reusing what you saved, then rating. */
export function sortDeck(recipes: Recipe[], prefs: Preferences, saved: Recipe[]): Recipe[] {
  const score = (r: Recipe) =>
    (prefs.cuisines.includes(r.cuisine) ? 10 : 0) + fridgeIngredientsUsed(r, prefs).length * 3 + sharedWith(r, saved).length * 1.5 + r.rating
  return [...recipes].sort((a, b) => score(b) - score(a))
}
