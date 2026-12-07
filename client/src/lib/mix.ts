import type { IngredientRole, Recipe } from '../types.ts'

export const ROLES: { id: IngredientRole; label: string }[] = [
  { id: 'base', label: 'Base' },
  { id: 'protein', label: 'Protein' },
  { id: 'veg', label: 'Veggies' },
  { id: 'sauce', label: 'Sauce & flavour' },
  { id: 'topping', label: 'Toppings' },
]

export type MixPicks = Record<IngredientRole, 'a' | 'b'>

export const defaultPicks = (): MixPicks => ({ base: 'a', protein: 'b', veg: 'a', sauce: 'b', topping: 'b' })

const shortName = (r: Recipe) => r.title.split(' ').slice(-1)[0]

export const defaultMixName = (a: Recipe, b: Recipe) => `${shortName(b)}-style ${shortName(a)}`

/** Build a new recipe by taking each ingredient role (base, protein, sauce…) from recipe A or B. */
export function mixRecipes(a: Recipe, b: Recipe, picks: MixPicks, title?: string): Recipe {
  const lines = ROLES.flatMap(({ id: role }) => {
    const primary = picks[role] === 'a' ? a : b
    const fallback = primary === a ? b : a
    const fromPrimary = primary.ingredients.filter((i) => i.role === role)
    return fromPrimary.length ? fromPrimary : fallback.ingredients.filter((i) => i.role === role)
  })
  const byId = new Map<string, Recipe['ingredients'][number]>()
  for (const l of lines) {
    const prev = byId.get(l.id)
    byId.set(l.id, prev ? { ...prev, qty: Math.max(prev.qty, l.qty) } : l)
  }
  const fromA = ROLES.filter((r) => picks[r.id] === 'a').map((r) => r.label.toLowerCase())
  const fromB = ROLES.filter((r) => picks[r.id] === 'b').map((r) => r.label.toLowerCase())
  return {
    id: `mix-${a.id}-${b.id}-${Date.now().toString(36)}`,
    title: title?.trim() || defaultMixName(a, b),
    emoji: `${a.emoji}${b.emoji}`,
    description: `Your remix: ${fromA.join(', ') || 'nothing'} from ${a.title}; ${fromB.join(', ') || 'nothing'} from ${b.title}.`,
    cuisine: a.cuisine,
    minutes: Math.max(a.minutes, b.minutes) + 5,
    difficulty: a.difficulty === 'Medium' || b.difficulty === 'Medium' ? 'Medium' : 'Easy',
    servings: 2,
    author: 'You',
    rating: Math.round(((a.rating + b.rating) / 2) * 10) / 10,
    ingredients: [...byId.values()],
    mixedFrom: [a.id, b.id],
  }
}
