import type { IngredientRole, Recipe, RecipeIngredient } from '../types.ts'
import { roundQty } from './shopping.ts'

/** Ingredient amount scaled from the recipe's servings to `people`, rounded for the kitchen. */
export const scaledQty = (line: RecipeIngredient, recipe: Recipe, people: number) =>
  roundQty((line.qty * people) / recipe.servings, line.unit)

const joinList = (items: string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

/**
 * The recipe's own steps or, for recipes without any (remixes, fridge creations), a simple
 * guide built from what each ingredient is for.
 */
export function recipeSteps(recipe: Recipe): string[] {
  if (recipe.steps?.length) return recipe.steps
  const names = (role: IngredientRole) =>
    joinList(recipe.ingredients.filter((i) => i.role === role).map((i) => i.name.replace(/\s*\(can\)/i, '').toLowerCase()))
  const [base, protein, veg, sauce, topping] = (['base', 'protein', 'veg', 'sauce', 'topping'] as const).map(names)
  return [
    base && `Prepare the ${base}: cook it according to the pack instructions, or toast or warm it as needed.`,
    protein && `Cook the ${protein} in a hot pan with a little oil until cooked through.`,
    veg && `Chop the ${veg} and cook until tender.`,
    sauce && `Stir in the ${sauce}, season with salt and pepper, and let everything simmer for a few minutes.`,
    topping ? `Serve topped with ${topping}.` : 'Taste, adjust the seasoning, and serve.',
  ].filter((s): s is string => !!s)
}

const UNIT_WORDS: Record<string, [one: string, many: string]> = {
  g: ['gram', 'grams'], ml: ['milliliter', 'milliliters'], tbsp: ['tablespoon', 'tablespoons'], tsp: ['teaspoon', 'teaspoons'],
  cans: ['can', 'cans'], cloves: ['clove', 'cloves'], bunch: ['bunch', 'bunches'], slices: ['slice', 'slices'],
  cm: ['centimeter', 'centimeters'], pinch: ['pinch', 'pinches'],
}

/** "200 grams of spaghetti", "1 can of chickpeas", "4 eggs" */
export function spokenIngredient(line: RecipeIngredient, qty: number): string {
  const name = line.name.replace(/\s*\(can\)/i, '').toLowerCase()
  const words = UNIT_WORDS[line.unit]
  return words ? `${qty} ${qty === 1 ? words[0] : words[1]} of ${name}` : `${qty} ${name}`
}

/** What to read aloud, in parts: [0] title + ingredients, then one part per step (so each can be highlighted). */
export function speechParts(recipe: Recipe, people: number): string[] {
  const ingredients = recipe.ingredients.map((l) => spokenIngredient(l, scaledQty(l, recipe, people)))
  return [
    `${recipe.title}. For ${people} ${people === 1 ? 'person' : 'people'}, about ${recipe.minutes} minutes. You will need: ${joinList(ingredients)}.`,
    ...recipeSteps(recipe).map((step, i) => `Step ${i + 1}. ${step}`),
  ]
}
