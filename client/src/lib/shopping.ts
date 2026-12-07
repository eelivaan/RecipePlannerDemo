import type { Aisle, PlanDay, Preferences, ShoppingItem } from '../types.ts'

const COUNTABLE = new Set(['pcs', 'cans', 'cloves', 'bunch', 'slices', 'cm', 'tbsp', 'tsp', 'pinch'])

export function roundQty(qty: number, unit: string) {
  if (COUNTABLE.has(unit)) return Math.ceil(qty)
  return Math.ceil(qty / 10) * 10 // grams / ml → nearest 10 up
}

export const AISLE_ORDER: Aisle[] = ['Produce', 'Meat & Fish', 'Dairy & Eggs', 'Bakery', 'Grains & Pasta', 'Pantry', 'Spices & Sauces']

/** One combined list for the whole week, scaled to the number of people. */
export function buildShoppingList(plan: PlanDay[], prefs: Preferences): ShoppingItem[] {
  const map = new Map<string, ShoppingItem>()
  for (const { recipe } of plan) {
    const scale = prefs.people / recipe.servings
    for (const { qty, role: _r, ...ing } of recipe.ingredients) {
      const item = map.get(ing.id) ?? { ingredient: ing, qty: 0, usedIn: [], haveAtHome: prefs.atHome.includes(ing.id) }
      item.qty += qty * scale
      if (!item.usedIn.includes(recipe.title)) item.usedIn.push(recipe.title)
      map.set(ing.id, item)
    }
  }
  return [...map.values()]
    .map((i) => ({ ...i, qty: roundQty(i.qty, i.ingredient.unit) }))
    .sort((a, b) => AISLE_ORDER.indexOf(a.ingredient.aisle) - AISLE_ORDER.indexOf(b.ingredient.aisle) || a.ingredient.name.localeCompare(b.ingredient.name))
}
