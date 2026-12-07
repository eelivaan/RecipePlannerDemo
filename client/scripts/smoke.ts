// Quick logic check without a browser: node --experimental-strip-types scripts/smoke.ts
import { INGREDIENT_CATALOG, MOCK_RECIPES } from '../src/data/mockRecipes.ts'
import { DEFAULT_PREFERENCES, ingredientCatalog, isAllowed } from '../src/lib/preferences.ts'
import { generatePlan, ingredientUsage } from '../src/lib/planner.ts'
import { buildShoppingList } from '../src/lib/shopping.ts'
import { defaultPicks, mixRecipes } from '../src/lib/mix.ts'
import { checkRecipe, createFridgeRecipe, fridgeFilterIngredients, fridgeMatches, passesFridgeFilter, shoppingNeeds } from '../src/lib/fridge.ts'
import { recipeSteps, speechParts } from '../src/lib/speech.ts'
import { cartItemsFor, mergeCartItems, toCartItem } from '../src/lib/cart.ts'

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
const fridgePrefs = { ...DEFAULT_PREFERENCES, atHome: fridgeIds }
const matches = fridgeMatches(MOCK_RECIPES, fridgePrefs)
const cookNow = matches.filter((m) => shoppingNeeds(m).length === 0).map((m) => m.recipe.title)
console.log(`\nFridge (${fridgeIds.join(', ')}) → cook now: ${cookNow.join(', ')}`)
console.log(`Almost (1–2 missing): ${matches.filter((m) => shoppingNeeds(m).length > 0 && shoppingNeeds(m).length <= 2).map((m) => `${m.recipe.title} [+${shoppingNeeds(m).map((l) => l.ingredient.name).join(', ')}]`).join('; ')}`)
console.assert(cookNow.includes('Zucchini Feta Frittata'), 'frittata cookable (olive oil is a staple)')
console.assert(matches.every((m) => m.missing.every((l) => !fridgeIds.includes(l.ingredient.id) && !l.ingredient.pantry)), 'missing never lists fridge items or staples')
console.assert(matches.every((m, i) => i === 0 || shoppingNeeds(matches[i - 1]).length <= shoppingNeeds(m).length), 'sorted by fewest to buy')

// Amounts: the frittata needs 5 eggs for 2 people; with only 2 eggs you're 3 short
const counted = { ...fridgePrefs, atHomeQty: { eggs: 2 } }
const frittata = checkRecipe(MOCK_RECIPES.find((r) => r.id === 'zucchini-frittata')!, counted)
console.log(`Frittata with 2 eggs → short: ${frittata.short.map((l) => `${l.ingredient.name} +${l.toBuy}`).join(', ')}`)
console.assert(frittata.short.length === 1 && frittata.short[0].toBuy === 3, 'short by 3 eggs')
console.assert(checkRecipe(frittata.recipe, { ...counted, people: 4 }).short[0]?.toBuy === 8, 'scales to people: 10 eggs needed for 4')
const eggList = buildShoppingList([{ day: 'Mon', recipe: frittata.recipe, repeat: false }], counted).find((i) => i.ingredient.id === 'eggs')!
console.assert(eggList.buy === 3 && !eggList.haveAtHome && eggList.have === 2, 'shopping list buys only the 3 missing eggs')

const own = createFridgeRecipe(INGREDIENT_CATALOG.filter((i) => ['eggs', 'spinach', 'rice'].includes(i.id)), MOCK_RECIPES, { minutes: 15, servings: 2, have: { eggs: 2 } })
console.log(`Created: ${own.emoji} ${own.title} (${own.cuisine}, ${own.minutes} min) → ${own.ingredients.map((i) => `${i.name} ${i.qty}${i.unit} [${i.role}]`).join(', ')}`)
console.assert(own.ingredients.map((i) => i.role).join() === 'base,protein,veg', 'roles inferred and ordered')
console.assert(own.ingredients.find((i) => i.id === 'eggs')?.qty === 2, 'created recipe never uses more than you have')
console.assert(shoppingNeeds(checkRecipe(own, { ...DEFAULT_PREFERENCES, atHome: ['eggs', 'spinach', 'rice'], atHomeQty: { eggs: 2 } })).length === 0, 'created recipe is cookable from the fridge')
console.assert(isAllowed(own, prefs), 'created recipe passes the vegetarian prefs')

// Read aloud: what gets spoken, and steps for recipes that don't have their own
const pasta = MOCK_RECIPES.find((r) => r.id === 'creamy-tomato-pasta')!
const spoken = speechParts(pasta, 4)
console.log(`\nSpoken intro: ${spoken[0]}\n${spoken[1]}`)
console.assert(MOCK_RECIPES.every((r) => (r.steps?.length ?? 0) >= 3), 'every mock recipe has steps')
console.assert(spoken.length === 1 + pasta.steps!.length && spoken[0].includes('400 grams of spaghetti') && spoken[0].includes('For 4 people'), 'ingredients scaled to people and spoken in words')
console.assert(spoken[0].includes('1 can of chickpeas') === false && speechParts(MOCK_RECIPES[1], 2)[0].includes('1 can of chickpeas'), 'units read naturally')
console.log(`Generated steps for the remix: ${recipeSteps(mix).join(' | ')}`)
console.assert(recipeSteps(mix).length >= 3 && recipeSteps(own).at(-1)!.startsWith('Taste'), 'remixes and fridge recipes get generated steps')

// Cart: adding the same ingredient twice sums the amounts
const eggsItem = toCartItem(INGREDIENT_CATALOG.find((i) => i.id === 'eggs')!, 3)
const cartAfter = mergeCartItems(mergeCartItems([], [eggsItem]), [eggsItem, toCartItem(INGREDIENT_CATALOG.find((i) => i.id === 'garlic')!, 2)])
console.log(`\nCart: ${cartAfter.map((i) => `${i.name} ${i.qty} ${i.unit}`).join(', ')}`)
console.assert(cartAfter.length === 2 && cartAfter[0].qty === 6, 'merges quantities')
console.assert(cartItemsFor(shoppingNeeds(frittata))[0]?.qty === 3, 'cart gets only what the fridge is short of')

// Fridge filter: with 2 eggs and yogurt in the fridge, only meals using eggs or yogurt are shown
const eggsYogurt = { ...DEFAULT_PREFERENCES, atHome: ['eggs', 'yogurt'], atHomeQty: { eggs: 2 } }
const filterIngs = fridgeFilterIngredients(eggsYogurt, ingredientCatalog(MOCK_RECIPES))
const shown = MOCK_RECIPES.filter((r) => passesFridgeFilter(r, eggsYogurt, filterIngs.length > 0))
console.log(`\nFridge filter (eggs, yogurt): ${shown.length}/${MOCK_RECIPES.length} → ${shown.map((r) => r.title).join(', ')}`)
console.assert(shown.length > 0 && shown.length < MOCK_RECIPES.length, 'filter narrows the list')
console.assert(shown.every((r) => r.ingredients.some((i) => i.id === 'eggs' || i.id === 'yogurt')), 'every shown meal uses eggs or yogurt')
console.assert(MOCK_RECIPES.filter((r) => passesFridgeFilter(r, eggsYogurt, false)).length === MOCK_RECIPES.length, 'switching it off shows everything')
const pantryOnly = { ...DEFAULT_PREFERENCES, atHome: ['oliveOil'] }
console.assert(fridgeFilterIngredients(pantryOnly, ingredientCatalog(MOCK_RECIPES)).length === 0, 'pantry staples alone do not filter')
