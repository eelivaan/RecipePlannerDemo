import type { Ingredient, IngredientRole, Recipe } from '../types.ts'

/**
 * MOCK DATA – stands in for the `ingredients`, `recipes` and `recipe_ingredients` tables.
 * Recipes deliberately share ingredients (tomatoes, spinach, chickpeas, rice…) so the
 * planner can show how one shopping trip covers several meals.
 */
const I = {
  pasta: { name: 'Spaghetti', unit: 'g', aisle: 'Grains & Pasta', emoji: '🍝', allergens: ['gluten'] },
  rice: { name: 'Rice', unit: 'g', aisle: 'Grains & Pasta', emoji: '🍚', allergens: [] },
  tortillas: { name: 'Tortillas', unit: 'pcs', aisle: 'Bakery', emoji: '🫓', allergens: ['gluten'] },
  noodles: { name: 'Rice noodles', unit: 'g', aisle: 'Grains & Pasta', emoji: '🍜', allergens: [] },
  bread: { name: 'Sourdough bread', unit: 'slices', aisle: 'Bakery', emoji: '🍞', allergens: ['gluten'] },
  potatoes: { name: 'Potatoes', unit: 'g', aisle: 'Produce', emoji: '🥔', allergens: [] },
  quinoa: { name: 'Quinoa', unit: 'g', aisle: 'Grains & Pasta', emoji: '🌾', allergens: [] },

  chicken: { name: 'Chicken breast', unit: 'g', aisle: 'Meat & Fish', emoji: '🍗', allergens: [], animal: 'meat' },
  salmon: { name: 'Salmon fillet', unit: 'g', aisle: 'Meat & Fish', emoji: '🐟', allergens: ['fish'], animal: 'fish' },
  shrimp: { name: 'Shrimp', unit: 'g', aisle: 'Meat & Fish', emoji: '🍤', allergens: ['shellfish'], animal: 'fish' },
  beef: { name: 'Ground beef', unit: 'g', aisle: 'Meat & Fish', emoji: '🥩', allergens: [], animal: 'meat' },
  tofu: { name: 'Firm tofu', unit: 'g', aisle: 'Dairy & Eggs', emoji: '🧊', allergens: ['soy'] },
  chickpeas: { name: 'Chickpeas (can)', unit: 'cans', aisle: 'Pantry', emoji: '🫘', allergens: [] },
  blackBeans: { name: 'Black beans (can)', unit: 'cans', aisle: 'Pantry', emoji: '🫘', allergens: [] },
  lentils: { name: 'Red lentils', unit: 'g', aisle: 'Pantry', emoji: '🥣', allergens: [] },
  eggs: { name: 'Eggs', unit: 'pcs', aisle: 'Dairy & Eggs', emoji: '🥚', allergens: ['egg'], animal: 'egg' },

  tomatoes: { name: 'Cherry tomatoes', unit: 'g', aisle: 'Produce', emoji: '🍅', allergens: [] },
  cannedTomatoes: { name: 'Crushed tomatoes (can)', unit: 'cans', aisle: 'Pantry', emoji: '🥫', allergens: [] },
  spinach: { name: 'Baby spinach', unit: 'g', aisle: 'Produce', emoji: '🥬', allergens: [] },
  pepper: { name: 'Bell pepper', unit: 'pcs', aisle: 'Produce', emoji: '🫑', allergens: [] },
  onion: { name: 'Red onion', unit: 'pcs', aisle: 'Produce', emoji: '🧅', allergens: [] },
  garlic: { name: 'Garlic', unit: 'cloves', aisle: 'Produce', emoji: '🧄', allergens: [] },
  broccoli: { name: 'Broccoli', unit: 'g', aisle: 'Produce', emoji: '🥦', allergens: [] },
  zucchini: { name: 'Zucchini', unit: 'pcs', aisle: 'Produce', emoji: '🥒', allergens: [] },
  avocado: { name: 'Avocado', unit: 'pcs', aisle: 'Produce', emoji: '🥑', allergens: [] },
  mushrooms: { name: 'Mushrooms', unit: 'g', aisle: 'Produce', emoji: '🍄', allergens: [] },
  cucumber: { name: 'Cucumber', unit: 'pcs', aisle: 'Produce', emoji: '🥒', allergens: [] },
  corn: { name: 'Sweetcorn', unit: 'g', aisle: 'Pantry', emoji: '🌽', allergens: [] },
  carrot: { name: 'Carrots', unit: 'pcs', aisle: 'Produce', emoji: '🥕', allergens: [] },
  lime: { name: 'Lime', unit: 'pcs', aisle: 'Produce', emoji: '🍋', allergens: [] },
  lemon: { name: 'Lemon', unit: 'pcs', aisle: 'Produce', emoji: '🍋', allergens: [] },
  basil: { name: 'Fresh basil', unit: 'bunch', aisle: 'Produce', emoji: '🌿', allergens: [] },
  cilantro: { name: 'Cilantro', unit: 'bunch', aisle: 'Produce', emoji: '🌿', allergens: [] },
  ginger: { name: 'Fresh ginger', unit: 'cm', aisle: 'Produce', emoji: '🫚', allergens: [] },
  dill: { name: 'Fresh dill', unit: 'bunch', aisle: 'Produce', emoji: '🌿', allergens: [] },

  cream: { name: 'Cooking cream', unit: 'ml', aisle: 'Dairy & Eggs', emoji: '🥛', allergens: ['dairy'], animal: 'dairy' },
  parmesan: { name: 'Parmesan', unit: 'g', aisle: 'Dairy & Eggs', emoji: '🧀', allergens: ['dairy'], animal: 'dairy' },
  feta: { name: 'Feta', unit: 'g', aisle: 'Dairy & Eggs', emoji: '🧀', allergens: ['dairy'], animal: 'dairy' },
  yogurt: { name: 'Greek yogurt', unit: 'g', aisle: 'Dairy & Eggs', emoji: '🥣', allergens: ['dairy'], animal: 'dairy' },
  coconutMilk: { name: 'Coconut milk (can)', unit: 'cans', aisle: 'Pantry', emoji: '🥥', allergens: [] },
  peanutButter: { name: 'Peanut butter', unit: 'tbsp', aisle: 'Pantry', emoji: '🥜', allergens: ['peanuts'] },
  cashews: { name: 'Cashews', unit: 'g', aisle: 'Pantry', emoji: '🌰', allergens: ['nuts'] },
  sesame: { name: 'Sesame seeds', unit: 'tbsp', aisle: 'Spices & Sauces', emoji: '⚪', allergens: ['sesame'] },

  soy: { name: 'Soy sauce', unit: 'tbsp', aisle: 'Spices & Sauces', emoji: '🍶', allergens: ['soy', 'gluten'], pantry: true },
  curry: { name: 'Curry paste', unit: 'tbsp', aisle: 'Spices & Sauces', emoji: '🍛', allergens: [] },
  oliveOil: { name: 'Olive oil', unit: 'tbsp', aisle: 'Spices & Sauces', emoji: '🫒', allergens: [], pantry: true },
  cumin: { name: 'Cumin', unit: 'tsp', aisle: 'Spices & Sauces', emoji: '🧂', allergens: [], pantry: true },
  paprika: { name: 'Smoked paprika', unit: 'tsp', aisle: 'Spices & Sauces', emoji: '🌶️', allergens: [], pantry: true },
  salt: { name: 'Salt & pepper', unit: 'pinch', aisle: 'Spices & Sauces', emoji: '🧂', allergens: [], pantry: true },
} satisfies Record<string, Omit<Ingredient, 'id'>>

type IngId = keyof typeof I

export const INGREDIENT_CATALOG: Ingredient[] = (Object.keys(I) as IngId[]).map((id) => ({ id, ...I[id] }) as Ingredient)

const line = (id: IngId, qty: number, role: IngredientRole) => ({ id, ...I[id], qty, role }) as Recipe['ingredients'][number]

export const MOCK_RECIPES: Recipe[] = [
  {
    id: 'creamy-tomato-pasta', title: 'Creamy Tomato Pasta', emoji: '🍝', cuisine: 'Italian', minutes: 20, difficulty: 'Easy', servings: 2,
    author: 'Emma K.', rating: 4.8,
    description: 'Quick and creamy pasta with fresh tomatoes, garlic and basil. Perfect for a cozy dinner.',
    ingredients: [line('pasta', 200, 'base'), line('tomatoes', 250, 'veg'), line('garlic', 2, 'veg'), line('cream', 150, 'sauce'), line('basil', 1, 'topping'), line('parmesan', 30, 'topping'), line('oliveOil', 1, 'sauce')],
  },
  {
    id: 'chickpea-spinach-curry', title: 'Chickpea Spinach Curry', emoji: '🍛', cuisine: 'Indian', minutes: 25, difficulty: 'Easy', servings: 2,
    author: 'Ravi P.', rating: 4.7,
    description: 'Coconut curry loaded with chickpeas and spinach. Leftovers taste even better.',
    ingredients: [line('chickpeas', 1, 'protein'), line('spinach', 100, 'veg'), line('coconutMilk', 1, 'sauce'), line('curry', 2, 'sauce'), line('onion', 1, 'veg'), line('garlic', 2, 'veg'), line('ginger', 2, 'veg'), line('rice', 150, 'base'), line('cilantro', 1, 'topping')],
  },
  {
    id: 'chicken-burrito-bowl', title: 'Chicken Burrito Bowl', emoji: '🌯', cuisine: 'Mexican', minutes: 30, difficulty: 'Easy', servings: 2,
    author: 'Lucia M.', rating: 4.6,
    description: 'Smoky chicken, rice, black beans, corn and avocado with a squeeze of lime.',
    ingredients: [line('chicken', 300, 'protein'), line('rice', 150, 'base'), line('blackBeans', 1, 'protein'), line('corn', 100, 'veg'), line('avocado', 1, 'topping'), line('lime', 1, 'topping'), line('pepper', 1, 'veg'), line('paprika', 1, 'sauce'), line('cilantro', 1, 'topping')],
  },
  {
    id: 'shakshuka', title: 'Shakshuka', emoji: '🍳', cuisine: 'Mediterranean', minutes: 25, difficulty: 'Easy', servings: 2,
    author: 'Noa L.', rating: 4.8,
    description: 'Eggs poached in a spiced tomato and pepper sauce. Serve with crusty bread.',
    ingredients: [line('eggs', 4, 'protein'), line('cannedTomatoes', 1, 'sauce'), line('pepper', 1, 'veg'), line('onion', 1, 'veg'), line('garlic', 2, 'veg'), line('cumin', 1, 'sauce'), line('paprika', 1, 'sauce'), line('feta', 50, 'topping'), line('bread', 4, 'base')],
  },
  {
    id: 'teriyaki-salmon', title: 'Sticky Soy Salmon & Broccoli', emoji: '🐟', cuisine: 'Asian', minutes: 20, difficulty: 'Easy', servings: 2,
    author: 'Kenji T.', rating: 4.9,
    description: 'Glazed salmon with garlic-ginger broccoli on a bed of fluffy rice.',
    ingredients: [line('salmon', 300, 'protein'), line('broccoli', 250, 'veg'), line('rice', 150, 'base'), line('soy', 3, 'sauce'), line('ginger', 2, 'sauce'), line('garlic', 2, 'veg'), line('sesame', 1, 'topping')],
  },
  {
    id: 'tofu-stir-fry', title: 'Crispy Tofu Stir-Fry', emoji: '🥢', cuisine: 'Asian', minutes: 25, difficulty: 'Medium', servings: 2,
    author: 'Mai N.', rating: 4.5,
    description: 'Crunchy tofu, peppers and broccoli tossed in soy, garlic and ginger.',
    ingredients: [line('tofu', 300, 'protein'), line('broccoli', 200, 'veg'), line('pepper', 1, 'veg'), line('noodles', 150, 'base'), line('soy', 3, 'sauce'), line('garlic', 2, 'sauce'), line('ginger', 2, 'sauce'), line('cashews', 30, 'topping')],
  },
  {
    id: 'greek-chickpea-salad', title: 'Greek Chickpea Salad', emoji: '🥗', cuisine: 'Mediterranean', minutes: 10, difficulty: 'Easy', servings: 2,
    author: 'Eleni G.', rating: 4.4,
    description: 'Crunchy cucumber, tomatoes, red onion, chickpeas and feta with lemon.',
    ingredients: [line('chickpeas', 1, 'protein'), line('cucumber', 1, 'veg'), line('tomatoes', 200, 'veg'), line('onion', 1, 'veg'), line('feta', 100, 'topping'), line('lemon', 1, 'sauce'), line('oliveOil', 2, 'sauce'), line('quinoa', 100, 'base')],
  },
  {
    id: 'veggie-tacos', title: 'Black Bean Tacos', emoji: '🌮', cuisine: 'Mexican', minutes: 15, difficulty: 'Easy', servings: 2,
    author: 'Lucia M.', rating: 4.6,
    description: 'Smoky black beans, corn, avocado and lime in warm tortillas.',
    ingredients: [line('tortillas', 6, 'base'), line('blackBeans', 1, 'protein'), line('corn', 100, 'veg'), line('avocado', 1, 'topping'), line('onion', 1, 'veg'), line('lime', 1, 'sauce'), line('cilantro', 1, 'topping'), line('cumin', 1, 'sauce')],
  },
  {
    id: 'mushroom-risotto', title: 'Mushroom Spinach Risotto', emoji: '🍄', cuisine: 'Italian', minutes: 35, difficulty: 'Medium', servings: 2,
    author: 'Marco B.', rating: 4.7,
    description: 'Silky risotto with golden mushrooms, spinach and lots of parmesan.',
    ingredients: [line('rice', 180, 'base'), line('mushrooms', 250, 'veg'), line('spinach', 80, 'veg'), line('onion', 1, 'veg'), line('garlic', 2, 'veg'), line('parmesan', 40, 'topping'), line('oliveOil', 1, 'sauce')],
  },
  {
    id: 'shrimp-garlic-pasta', title: 'Garlic Shrimp Pasta', emoji: '🍤', cuisine: 'Italian', minutes: 20, difficulty: 'Easy', servings: 2,
    author: 'Emma K.', rating: 4.6,
    description: 'Juicy shrimp, cherry tomatoes and spinach with lemon and garlic.',
    ingredients: [line('pasta', 200, 'base'), line('shrimp', 250, 'protein'), line('tomatoes', 150, 'veg'), line('spinach', 60, 'veg'), line('garlic', 3, 'sauce'), line('lemon', 1, 'sauce'), line('oliveOil', 2, 'sauce')],
  },
  {
    id: 'red-lentil-dal', title: 'Red Lentil Dal', emoji: '🥣', cuisine: 'Indian', minutes: 30, difficulty: 'Easy', servings: 2,
    author: 'Ravi P.', rating: 4.8,
    description: 'Comforting lentils simmered with tomatoes, coconut, ginger and spices.',
    ingredients: [line('lentils', 180, 'protein'), line('cannedTomatoes', 1, 'sauce'), line('coconutMilk', 1, 'sauce'), line('onion', 1, 'veg'), line('garlic', 2, 'veg'), line('ginger', 2, 'veg'), line('cumin', 1, 'sauce'), line('rice', 150, 'base'), line('spinach', 60, 'veg')],
  },
  {
    id: 'peanut-noodles', title: 'Peanut Noodle Bowl', emoji: '🍜', cuisine: 'Asian', minutes: 15, difficulty: 'Easy', servings: 2,
    author: 'Mai N.', rating: 4.5,
    description: 'Rice noodles, crunchy carrots and cucumber in a creamy peanut-lime sauce.',
    ingredients: [line('noodles', 150, 'base'), line('peanutButter', 3, 'sauce'), line('soy', 2, 'sauce'), line('lime', 1, 'sauce'), line('carrot', 2, 'veg'), line('cucumber', 1, 'veg'), line('cilantro', 1, 'topping'), line('sesame', 1, 'topping')],
  },
  {
    id: 'salmon-potato-traybake', title: 'Nordic Salmon Traybake', emoji: '🥔', cuisine: 'Nordic', minutes: 35, difficulty: 'Easy', servings: 2,
    author: 'Sofia H.', rating: 4.6,
    description: 'Salmon, crispy potatoes and broccoli with a dill-yogurt sauce.',
    ingredients: [line('salmon', 300, 'protein'), line('potatoes', 400, 'base'), line('broccoli', 200, 'veg'), line('dill', 1, 'topping'), line('yogurt', 100, 'sauce'), line('lemon', 1, 'sauce'), line('oliveOil', 1, 'sauce')],
  },
  {
    id: 'beef-chili', title: 'Smoky Beef Chili', emoji: '🌶️', cuisine: 'Mexican', minutes: 40, difficulty: 'Medium', servings: 2,
    author: 'Jack R.', rating: 4.7,
    description: 'Hearty chili with beans, peppers and corn. Even better the next day.',
    ingredients: [line('beef', 300, 'protein'), line('blackBeans', 1, 'protein'), line('cannedTomatoes', 1, 'sauce'), line('pepper', 1, 'veg'), line('onion', 1, 'veg'), line('corn', 80, 'veg'), line('paprika', 2, 'sauce'), line('cumin', 1, 'sauce'), line('rice', 150, 'base')],
  },
  {
    id: 'zucchini-frittata', title: 'Zucchini Feta Frittata', emoji: '🥚', cuisine: 'Mediterranean', minutes: 20, difficulty: 'Easy', servings: 2,
    author: 'Noa L.', rating: 4.3,
    description: 'Fluffy eggs with zucchini, spinach and salty feta. Great for lunch too.',
    ingredients: [line('eggs', 5, 'protein'), line('zucchini', 1, 'veg'), line('spinach', 60, 'veg'), line('feta', 60, 'topping'), line('onion', 1, 'veg'), line('oliveOil', 1, 'sauce')],
  },
  {
    id: 'chicken-coconut-soup', title: 'Thai Coconut Chicken Soup', emoji: '🥥', cuisine: 'Asian', minutes: 30, difficulty: 'Medium', servings: 2,
    author: 'Kenji T.', rating: 4.7,
    description: 'Fragrant coconut broth with chicken, mushrooms, ginger and lime.',
    ingredients: [line('chicken', 250, 'protein'), line('coconutMilk', 1, 'sauce'), line('mushrooms', 150, 'veg'), line('ginger', 3, 'sauce'), line('lime', 1, 'sauce'), line('curry', 1, 'sauce'), line('noodles', 100, 'base'), line('cilantro', 1, 'topping')],
  },
  {
    id: 'stuffed-peppers', title: 'Quinoa Stuffed Peppers', emoji: '🫑', cuisine: 'Mediterranean', minutes: 40, difficulty: 'Medium', servings: 2,
    author: 'Eleni G.', rating: 4.4,
    description: 'Sweet peppers filled with quinoa, tomatoes, chickpeas and herbs.',
    ingredients: [line('pepper', 3, 'base'), line('quinoa', 120, 'base'), line('chickpeas', 1, 'protein'), line('cannedTomatoes', 1, 'sauce'), line('onion', 1, 'veg'), line('feta', 50, 'topping'), line('basil', 1, 'topping')],
  },
  {
    id: 'avocado-toast-eggs', title: 'Loaded Avocado Toast', emoji: '🥑', cuisine: 'Nordic', minutes: 10, difficulty: 'Easy', servings: 2,
    author: 'Sofia H.', rating: 4.5,
    description: 'Sourdough with smashed avocado, jammy eggs, tomatoes and lime.',
    ingredients: [line('bread', 4, 'base'), line('avocado', 2, 'topping'), line('eggs', 2, 'protein'), line('tomatoes', 100, 'veg'), line('lime', 1, 'sauce'), line('salt', 1, 'sauce')],
  },
]
