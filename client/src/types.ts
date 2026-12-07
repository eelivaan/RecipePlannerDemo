/**
 * Domain types. These mirror the shape the API/DB is expected to return,
 * so swapping mock data for a real backend only touches src/api/.
 */

export type Allergen = 'gluten' | 'dairy' | 'egg' | 'nuts' | 'peanuts' | 'fish' | 'shellfish' | 'soy' | 'sesame'
export type AnimalSource = 'meat' | 'fish' | 'dairy' | 'egg'
export type Aisle = 'Produce' | 'Meat & Fish' | 'Dairy & Eggs' | 'Pantry' | 'Grains & Pasta' | 'Spices & Sauces' | 'Bakery'
export type IngredientRole = 'base' | 'protein' | 'veg' | 'sauce' | 'topping'
export type Diet = 'none' | 'vegetarian' | 'vegan' | 'pescatarian'
export type Cuisine = 'Italian' | 'Asian' | 'Mexican' | 'Mediterranean' | 'Indian' | 'Nordic'

/** A catalog ingredient (DB table: ingredients) */
export interface Ingredient {
  id: string
  name: string
  unit: string
  aisle: Aisle
  emoji: string
  allergens: Allergen[]
  animal?: AnimalSource
  /** Staples most kitchens already have (oil, salt…) – listed separately in the shopping list */
  pantry?: boolean
}

/** An ingredient line inside a recipe (DB table: recipe_ingredients) */
export interface RecipeIngredient extends Ingredient {
  qty: number
  role: IngredientRole
}

/** A recipe (DB table: recipes). Quantities are for `servings` people. */
export interface Recipe {
  id: string
  title: string
  description: string
  emoji: string
  imageUrl?: string
  cuisine: Cuisine
  minutes: number
  difficulty: 'Easy' | 'Medium'
  servings: number
  author: string
  rating: number
  ingredients: RecipeIngredient[]
  /** Cooking instructions, in order. Optional: remixes and fridge recipes get a generated guide. */
  steps?: string[]
  /** Set when the user created this recipe by mixing two others */
  mixedFrom?: [string, string]
  /** Set when the user built this recipe from their fridge ingredients */
  fromFridge?: boolean
}

export interface Preferences {
  diet: Diet
  allergies: Allergen[]
  /** Free-text allergies/intolerances, matched against ingredient names */
  customAllergies: string[]
  dislikes: string[] // ingredient ids
  atHome: string[] // ingredient ids already in the fridge
  /** Optional amounts for fridge items, in the ingredient's unit. No entry = amount not tracked, assume enough. */
  atHomeQty: Record<string, number>
  /** Only show recipes that use at least one fridge ingredient (when the fridge has any) */
  fridgeFilter: boolean
  cuisines: Cuisine[]
  maxMinutes: number
  people: number
}

export interface PlanDay {
  day: string
  recipe: Recipe
  /** True if this recipe already appeared earlier in the week (cook-once, eat-twice) */
  repeat: boolean
}

export interface ShoppingItem {
  ingredient: Ingredient
  /** Total needed for the week */
  qty: number
  usedIn: string[] // recipe titles
  /** Amount in the fridge: 0 = none, Infinity = in the fridge but amount not tracked */
  have: number
  /** The fridge covers the whole amount */
  haveAtHome: boolean
  /** What's left to buy after using the fridge */
  buy: number
}

/** A line in the user's grocery-store cart */
export interface CartItem {
  ingredientId: string
  name: string
  emoji: string
  unit: string
  qty: number
}
