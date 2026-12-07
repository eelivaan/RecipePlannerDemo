// Quick logic check without a browser: node --experimental-strip-types scripts/smoke.ts
import { MOCK_RECIPES } from '../src/data/mockRecipes.ts'
import { DEFAULT_PREFERENCES, isAllowed } from '../src/lib/preferences.ts'
import { generatePlan, ingredientUsage } from '../src/lib/planner.ts'
import { buildShoppingList } from '../src/lib/shopping.ts'
import { defaultPicks, mixRecipes } from '../src/lib/mix.ts'

const prefs = { ...DEFAULT_PREFERENCES, diet: 'vegetarian' as const, allergies: ['peanuts' as const], atHome: ['spinach'] }
const allowed = MOCK_RECIPES.filter((r) => isAllowed(r, prefs))
console.log(`Allowed for vegetarian + peanut allergy: ${allowed.length}/${MOCK_RECIPES.length}`)
const banned = MOCK_RECIPES.filter((r) => !isAllowed(r, prefs)).map((r) => r.title)
console.assert(banned.includes('Peanut Noodle Bowl') && banned.includes('Chicken Burrito Bowl'), 'filters work')

const liked = allowed.slice(0, 5)
const mix = mixRecipes(liked[0], liked[1], defaultPicks())
console.log(`Mix: ${mix.title} -> ${mix.ingredients.map((i) => i.name).join(', ')}`)

const plan = generatePlan([...liked, mix], prefs)
console.log('\nPlan:'); plan.forEach((d) => console.log(`  ${d.day}: ${d.recipe.title}${d.repeat ? ' (repeat)' : ''}`))
console.assert(plan.length === 7, '7 days')
console.assert(plan.every((d, i) => i === 0 || d.recipe.id !== plan[i - 1].recipe.id), 'no back-to-back repeats')

const usage = ingredientUsage(plan)
console.log(`\nReused in 2+ meals: ${usage.filter((u) => u.recipes.length > 1).map((u) => `${u.ingredient.name}(${u.recipes.length})`).join(', ')}`)
const list = buildShoppingList(plan, prefs)
console.log(`Shopping list: ${list.length} items, spinach marked at home: ${list.find((i) => i.ingredient.id === 'spinach')?.haveAtHome}`)
console.log('\nOne liked meal only:', generatePlan([liked[0]], prefs).map((d) => d.recipe.title).join(' | '))
const many = generatePlan(allowed, prefs)
console.log('\nAll allowed liked (picks 7 best-overlapping):', many.map((d) => d.recipe.title).join(' | '))
console.assert(new Set(many.map((d) => d.recipe.id)).size === 7, '7 distinct when enough liked')
