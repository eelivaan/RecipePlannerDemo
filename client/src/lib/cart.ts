import type { CartItem, Ingredient } from '../types.ts'
import type { FridgeLine } from './fridge.ts'

export const toCartItem = (ingredient: Ingredient, qty: number): CartItem => ({
  ingredientId: ingredient.id,
  name: ingredient.name,
  emoji: ingredient.emoji,
  unit: ingredient.unit,
  qty,
})

/** Cart items for what a recipe still needs (see `shoppingNeeds`). */
export const cartItemsFor = (lines: FridgeLine[]) => lines.map((l) => toCartItem(l.ingredient, l.toBuy))

/** Add items to a cart, summing quantities when the same ingredient is added again. */
export function mergeCartItems(cart: CartItem[], added: CartItem[]): CartItem[] {
  const out = cart.map((i) => ({ ...i }))
  for (const a of added) {
    const hit = out.find((i) => i.ingredientId === a.ingredientId)
    if (hit) hit.qty += a.qty
    else out.push({ ...a })
  }
  return out
}
