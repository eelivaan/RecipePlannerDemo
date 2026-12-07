import type { Recipe } from '../types.ts'
import { MOCK_RECIPES } from '../data/mockRecipes.ts'

/**
 * Data-access boundary. The UI only talks to `recipeRepository`.
 * Today it serves mock data; set VITE_API_URL to load from a real backend/DB
 * (expected endpoint: GET {VITE_API_URL}/recipes -> Recipe[]).
 */
export interface RecipeRepository {
  listRecipes(): Promise<Recipe[]>
}

class MockRecipeRepository implements RecipeRepository {
  async listRecipes(): Promise<Recipe[]> {
    await new Promise((r) => setTimeout(r, 250)) // simulate network
    return structuredClone(MOCK_RECIPES)
  }
}

class HttpRecipeRepository implements RecipeRepository {
  private readonly baseUrl: string
  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  async listRecipes(): Promise<Recipe[]> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/recipes`)
    if (!res.ok) throw new Error(`Failed to load recipes (${res.status})`)
    return (await res.json()) as Recipe[]
  }
}

const apiUrl = import.meta.env.VITE_API_URL as string | undefined

export const recipeRepository: RecipeRepository = apiUrl
  ? new HttpRecipeRepository(apiUrl)
  : new MockRecipeRepository()

export const dataSourceLabel = apiUrl ? `API · ${apiUrl}` : 'Mock data'
