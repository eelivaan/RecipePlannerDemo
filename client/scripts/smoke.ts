// Quick logic check without a browser: node --experimental-strip-types scripts/smoke.ts
import { INGREDIENT_CATALOG, MOCK_RECIPES } from '../src/data/mockRecipes.ts'
import { DEFAULT_PREFERENCES, isAllowed } from '../src/lib/preferences.ts'
import { generatePlan, ingredientUsage } from '../src/lib/planner.ts'
import { buildShoppingList } from '../src/lib/shopping.ts'
import { defaultPicks, mixRecipes } from '../src/lib/mix.ts'
import { createFridgeRecipe, fridgeMatches } from '../src/lib/fridge.ts'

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

// Fridge: what can I cook with only what I have, and can I build my own recipe from it?
const fridgeIds = ['eggs', 'zucchini', 'spinach', 'feta', 'onion']
const matches = fridgeMatches(MOCK_RECIPES, fridgeIds)
const cookNow = matches.filter((m) => m.missing.length === 0).map((m) => m.recipe.title)
console.log(`\nFridge (${fridgeIds.join(', ')}) → cook now: ${cookNow.join(', ')}`)
console.log(`Almost (1–2 missing): ${matches.filter((m) => m.missing.length > 0 && m.missing.length <= 2).map((m) => `${m.recipe.title} [+${m.missing.map((i) => i.name).join(', ')}]`).join('; ')}`)
console.assert(cookNow.includes('Zucchini Feta Frittata'), 'frittata cookable (olive oil is a staple)')
console.assert(matches.every((m) => m.missing.every((i) => !fridgeIds.includes(i.id) && !i.pantry)), 'missing never lists fridge items or staples')
console.assert(matches.every((m, i) => i === 0 || matches[i - 1].missing.length <= m.missing.length), 'sorted by fewest missing')

const own = createFridgeRecipe(INGREDIENT_CATALOG.filter((i) => ['eggs', 'spinach', 'rice'].includes(i.id)), MOCK_RECIPES, { minutes: 15 })
console.log(`Created: ${own.emoji} ${own.title} (${own.cuisine}, ${own.minutes} min) → ${own.ingredients.map((i) => `${i.name} ${i.qty}${i.unit} [${i.role}]`).join(', ')}`)
console.assert(own.ingredients.map((i) => i.role).join() === 'base,protein,veg', 'roles inferred and ordered')
console.assert(fridgeMatches([own], ['eggs', 'spinach', 'rice'])[0]?.missing.length === 0, 'created recipe is cookable from the fridge')
console.assert(isAllowed(own, prefs), 'created recipe passes the vegetarian prefs')
