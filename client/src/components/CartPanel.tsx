import type { CartItem } from '../types.ts'
import type { Cart } from '../hooks/useCart.ts'
import { GhostButton, Modal, PrimaryButton } from './ui.tsx'

function ItemList({ items, onRemove }: { items: CartItem[]; onRemove?: (id: string) => void }) {
  return (
    <ul className="divide-y divide-berry-soft">
      {items.map((i) => (
        <li key={i.ingredientId} className="flex items-center gap-3 py-2 text-sm">
          <span className="text-xl">{i.emoji}</span>
          <span className="flex-1 font-semibold">{i.name}</span>
          <span className="font-black">{i.qty} <span className="text-xs font-semibold text-ink/50">{i.unit}</span></span>
          {onRemove && (
            <button onClick={() => onRemove(i.ingredientId)} aria-label={`Remove ${i.name}`}
              className="h-7 w-7 rounded-full text-ink/40 transition hover:bg-berry-soft hover:text-rose-600">✕</button>
          )}
        </li>
      ))}
    </ul>
  )
}

export function CartPanel({ cart }: { cart: Cart }) {
  return (
    <Modal label="Shopping cart" onClose={cart.close}>
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">🛒 {cart.connected ? `Your ${cart.storeName} cart` : 'Connect your shopping cart'}</h2>
            <p className="text-sm text-ink/60">
              {cart.connected
                ? `${cart.items.length} item${cart.items.length === 1 ? '' : 's'}. Check out in your store's app when you're ready.`
                : 'Send missing ingredients straight to your online grocery cart.'}
            </p>
          </div>
          <button onClick={cart.close} aria-label="Close" className="h-9 w-9 shrink-0 rounded-full bg-berry-soft text-lg">✕</button>
        </div>

        {!cart.connected ? (
          <>
            {cart.pending.length > 0 && (
              <div className="rounded-2xl bg-sky-soft/70 p-3">
                <p className="text-sm font-bold">Ready to add once you connect:</p>
                <ItemList items={cart.pending} />
              </div>
            )}
            <PrimaryButton onClick={cart.connect} disabled={cart.busy}>
              {cart.busy ? 'Connecting…' : `🔗 Connect to ${cart.storeName}`}
            </PrimaryButton>
            {cart.demo && (
              <p className="text-xs text-ink/50">
                Demo mode: the cart is kept in this browser. Set VITE_CART_API_URL to connect a real store (see client/.env.example).
              </p>
            )}
          </>
        ) : (
          <>
            {cart.items.length === 0 ? (
              <p className="rounded-2xl bg-gray-50 p-4 text-center text-sm text-ink/60">
                Your cart is empty. Add missing ingredients from a recipe, the Fridge tab or your shopping list.
              </p>
            ) : (
              <ItemList items={cart.items} onRemove={cart.busy ? undefined : cart.remove} />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button onClick={cart.disconnect} className="text-xs font-bold text-ink/50 underline hover:text-rose-600">Disconnect {cart.storeName}</button>
              {cart.items.length > 0 && <GhostButton onClick={() => { if (confirm('Remove everything from your cart?')) void cart.clear() }}>🗑 Empty cart</GhostButton>}
            </div>
          </>
        )}
        {cart.error && <p className="rounded-2xl bg-rose-100 p-3 text-sm text-rose-700">{cart.error}</p>}
      </div>
    </Modal>
  )
}
