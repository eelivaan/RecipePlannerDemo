import type { CartItem } from '../types.ts'
import { mergeCartItems } from '../lib/cart.ts'

/**
 * Shopping-cart boundary, like recipeRepository: the UI only talks to `cartProvider`.
 * Without VITE_CART_API_URL it uses a demo cart kept in this browser. With it set, it calls your
 * backend, which holds the user's store login and forwards to the store's cart API:
 *   POST   {url}/cart/connect      connect (or confirm) the user's store account
 *   DELETE {url}/cart/connect      disconnect it
 *   GET    {url}/cart              -> CartItem[]
 *   POST   {url}/cart/items        body: CartItem[] -> CartItem[] (the whole cart after adding)
 *   DELETE {url}/cart/items/{id}   -> CartItem[]
 *   DELETE {url}/cart              -> CartItem[] (empty)
 */
export interface CartProvider {
  /** Shown in the UI, e.g. "Demo store" */
  readonly storeName: string
  /** True for the in-browser demo cart */
  readonly demo: boolean
  connect(): Promise<void>
  disconnect(): Promise<void>
  getItems(): Promise<CartItem[]>
  addItems(items: CartItem[]): Promise<CartItem[]>
  removeItem(ingredientId: string): Promise<CartItem[]>
  clear(): Promise<CartItem[]>
}

const DEMO_KEY = 'tastyly.demoCart'
const simulateNetwork = () => new Promise((r) => setTimeout(r, 250))

class DemoCartProvider implements CartProvider {
  readonly storeName = 'Demo store'
  readonly demo = true

  private read(): CartItem[] {
    try {
      return JSON.parse(localStorage.getItem(DEMO_KEY) ?? '[]') as CartItem[]
    } catch {
      return []
    }
  }

  private write(items: CartItem[]) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(items))
    return items
  }

  async connect() { await simulateNetwork() }
  async disconnect() {}
  async getItems() { await simulateNetwork(); return this.read() }
  async addItems(items: CartItem[]) { await simulateNetwork(); return this.write(mergeCartItems(this.read(), items)) }
  async removeItem(id: string) { await simulateNetwork(); return this.write(this.read().filter((i) => i.ingredientId !== id)) }
  async clear() { await simulateNetwork(); return this.write([]) }
}

class HttpCartProvider implements CartProvider {
  readonly storeName: string
  readonly demo = false
  private readonly baseUrl: string

  constructor(baseUrl: string, storeName: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.storeName = storeName
  }

  private async request(method: string, path: string, body?: unknown): Promise<Response> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      credentials: 'include', // the backend keeps the store session in a cookie
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`${this.storeName} cart request failed (${res.status})`)
    return res
  }

  private async items(method: string, path: string, body?: unknown) {
    return (await (await this.request(method, path, body)).json()) as CartItem[]
  }

  async connect() { await this.request('POST', '/cart/connect') }
  async disconnect() { await this.request('DELETE', '/cart/connect') }
  getItems() { return this.items('GET', '/cart') }
  addItems(items: CartItem[]) { return this.items('POST', '/cart/items', items) }
  removeItem(id: string) { return this.items('DELETE', `/cart/items/${encodeURIComponent(id)}`) }
  clear() { return this.items('DELETE', '/cart') }
}

const cartUrl = import.meta.env.VITE_CART_API_URL as string | undefined
const cartName = (import.meta.env.VITE_CART_STORE_NAME as string | undefined) || 'your store'

export const cartProvider: CartProvider = cartUrl ? new HttpCartProvider(cartUrl, cartName) : new DemoCartProvider()
