import type { Aisle, Ingredient, PlanDay, Preferences, ShoppingItem } from '../types.ts'
import { fridgeAmount } from './preferences.ts'

const COUNTABLE = new Set(['pcs', 'cans', 'cloves', 'bunch', 'slices', 'cm', 'tbsp', 'tsp', 'pinch'])

export function roundQty(qty: number, unit: string) {
  if (COUNTABLE.has(unit)) return Math.ceil(qty)
  return Math.ceil(qty / 10) * 10 // grams / ml → nearest 10 up
}

export const AISLE_ORDER: Aisle[] = ['Produce', 'Meat & Fish', 'Dairy & Eggs', 'Bakery', 'Grains & Pasta', 'Pantry', 'Spices & Sauces']

/** One combined list for the whole week, scaled to the number of people, minus what's in the fridge. */
export function buildShoppingList(plan: PlanDay[], prefs: Preferences): ShoppingItem[] {
  const map = new Map<string, { ingredient: Ingredient; qty: number; usedIn: string[] }>()
  for (const { recipe } of plan) {
    const scale = prefs.people / recipe.servings
    for (const { qty, role: _r, ...ing } of recipe.ingredients) {
      const item = map.get(ing.id) ?? { ingredient: ing, qty: 0, usedIn: [] }
      item.qty += qty * scale
      if (!item.usedIn.includes(recipe.title)) item.usedIn.push(recipe.title)
      map.set(ing.id, item)
    }
  }
  return [...map.values()]
    .map((i) => {
      const have = fridgeAmount(prefs, i.ingredient.id)
      const covered = have >= i.qty - 1e-9
      return { ...i, qty: roundQty(i.qty, i.ingredient.unit), have, haveAtHome: covered, buy: covered ? 0 : roundQty(i.qty - have, i.ingredient.unit) }
    })
    .sort((a, b) => AISLE_ORDER.indexOf(a.ingredient.aisle) - AISLE_ORDER.indexOf(b.ingredient.aisle) || a.ingredient.name.localeCompare(b.ingredient.name))
}
