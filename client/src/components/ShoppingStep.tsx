import { useState } from 'react'
import type { CartItem, ShoppingItem } from '../types.ts'
import { toCartItem } from '../lib/cart.ts'
import { AISLE_ORDER } from '../lib/shopping.ts'
import { Card, GhostButton, SectionTitle } from './ui.tsx'

export function ShoppingStep({ items, checked, setChecked, onBack, onAddToCart }: {
  items: ShoppingItem[]; checked: string[]; setChecked: (ids: string[]) => void; onBack: () => void; onAddToCart: (items: CartItem[]) => void
}) {
  const [copied, setCopied] = useState(false)
  const toBuy = items.filter((i) => !i.haveAtHome && !i.ingredient.pantry)
  const staples = items.filter((i) => i.ingredient.pantry && !i.haveAtHome)
  const atHome = items.filter((i) => i.haveAtHome)
  const multi = toBuy.filter((i) => i.usedIn.length > 1).length
  // Ticked-off items are already in the basket, so only send the rest
  const toSend = toBuy.filter((i) => !checked.includes(i.ingredient.id))

  const copy = async () => {
    const text = AISLE_ORDER.flatMap((aisle) => {
      const rows = toBuy.filter((i) => i.ingredient.aisle === aisle)
      return rows.length ? [`\n${aisle}`, ...rows.map((i) => `- ${i.ingredient.name}: ${i.buy} ${i.ingredient.unit}`)] : []
    }).join('\n')
    await navigator.clipboard.writeText(`Weekly shopping list${text}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const toggle = (id: string) => setChecked(checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id])

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-black">🛒 One list for the whole week</h2>
            <p className="text-sm text-ink/60">{toBuy.length} items · <span className="font-bold text-sky">{multi}</span> of them are used in more than one meal</p>
          </div>
          <div className="flex gap-2">
            <GhostButton onClick={onBack}>← Plan</GhostButton>
            <GhostButton onClick={copy}>{copied ? '✔ Copied' : '📋 Copy list'}</GhostButton>
            {toSend.length > 0 && (
              <button onClick={() => onAddToCart(toSend.map((i) => toCartItem(i.ingredient, i.buy)))} className="rounded-full bg-sky px-4 py-2 text-sm font-extrabold text-white shadow-md shadow-sky/30 transition hover:brightness-95 active:scale-95">
                🛒 Send {toSend.length} to cart
              </button>
            )}
          </div>
        </div>
        <div className="space-y-5">
          {AISLE_ORDER.map((aisle) => {
            const rows = toBuy.filter((i) => i.ingredient.aisle === aisle)
            if (!rows.length) return null
            return (
              <div key={aisle}>
                <h3 className="mb-1 text-xs font-black uppercase tracking-wider text-berry">{aisle}</h3>
                <ul className="divide-y divide-berry-soft">
                  {rows.map((i) => {
                    const done = checked.includes(i.ingredient.id)
                    return (
                      <li key={i.ingredient.id} className="flex cursor-pointer items-center gap-3 py-2" onClick={() => toggle(i.ingredient.id)}>
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-xs ${done ? 'border-berry bg-berry text-white' : 'border-berry/30'}`}>{done && '✓'}</span>
                        <span className="text-xl">{i.ingredient.emoji}</span>
                        <span className={`flex-1 font-semibold ${done ? 'text-ink/40 line-through' : ''}`}>
                          {i.ingredient.name}
                          {i.have > 0 && <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700" title={`The week needs ${i.qty} ${i.ingredient.unit}`}>🧊 {i.have} {i.ingredient.unit} at home</span>}
                        </span>
                        {i.usedIn.length > 1 && (
                          <span title={i.usedIn.join(', ')} className="rounded-full bg-sky-soft px-2 py-0.5 text-xs font-bold text-sky-800">🔁 {i.usedIn.length} meals</span>
                        )}
                        <span className="w-20 text-right font-black">{i.buy} <span className="text-xs font-semibold text-ink/50">{i.ingredient.unit}</span></span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="space-y-4">
        {atHome.length > 0 && (
          <Card>
            <SectionTitle hint="Not on your list: you have enough of these.">🧊 From your fridge</SectionTitle>
            <div className="flex flex-wrap gap-1.5 text-sm">{atHome.map((i) => <span key={i.ingredient.id} className="rounded-full bg-emerald-100 px-2.5 py-1">{i.ingredient.emoji} {i.ingredient.name}</span>)}</div>
          </Card>
        )}
        {staples.length > 0 && (
          <Card>
            <SectionTitle hint="Most kitchens have these. Check before you go.">🧂 Pantry staples</SectionTitle>
            <div className="flex flex-wrap gap-1.5 text-sm">{staples.map((i) => <span key={i.ingredient.id} className="rounded-full bg-gray-100 px-2.5 py-1">{i.ingredient.emoji} {i.ingredient.name}</span>)}</div>
          </Card>
        )}
        <FutureCard />
      </div>
    </div>
  )
}

export function FutureCard() {
  return (
    <div className="rounded-3xl bg-gradient-to-br from-ink to-[#3b1f5c] p-5 text-white shadow-xl">
      <h3 className="text-lg font-black">🚀 Coming in future versions</h3>
      <ul className="mt-3 space-y-2.5 text-sm text-white/85">
        <li><b className="text-white">🧠 Learns from your swipes.</b> Every like and skip teaches it your taste, so the deck gets smarter each week.</li>
        <li><b className="text-white">🧊 Smarter fridge.</b> Expiry reminders, and plans that use up what's about to go off first.</li>
        <li><b className="text-white">🛒 Real supermarket carts.</b> Live prices, pack sizes and deals from your store.</li>
      </ul>
    </div>
  )
}
