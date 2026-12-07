import { useCallback, useEffect, useRef, useState } from 'react'
import type { Recipe } from '../types.ts'
import { sharedWith } from '../lib/preferences.ts'
import { MetaPills, RecipeHero } from './ui.tsx'

const THRESHOLD = 110

function SwipeCard({ recipe, saved, onSwipe, isTop, paused }: { recipe: Recipe; saved: Recipe[]; onSwipe: (dir: 'left' | 'right') => void; isTop: boolean; paused: boolean }) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false })
  const [leaving, setLeaving] = useState<null | 'left' | 'right'>(null)
  const start = useRef({ x: 0, y: 0 })
  const shared = sharedWith(recipe, saved)

  const gone = useRef(false)
  const fly = useCallback((dir: 'left' | 'right') => {
    if (gone.current) return // ignore double taps while the card animates out
    gone.current = true
    setLeaving(dir)
    setTimeout(() => onSwipe(dir), 220)
  }, [onSwipe])

  // Keyboard + external button support
  useEffect(() => {
    if (!isTop || paused) return // arrow keys shouldn't swipe while a dialog is open
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') fly('right')
      if (e.key === 'ArrowLeft') fly('left')
    }
    const onBtn = (e: Event) => fly((e as CustomEvent<'left' | 'right'>).detail)
    window.addEventListener('keydown', onKey)
    window.addEventListener('deck-swipe', onBtn)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('deck-swipe', onBtn) }
  }, [isTop, paused, fly])

  const x = leaving ? (leaving === 'right' ? 600 : -600) : drag.x
  const style = {
    transform: `translate(${x}px, ${leaving ? drag.y : drag.y * 0.3}px) rotate(${x / 18}deg) ${isTop ? '' : 'scale(.95) translateY(14px)'}`,
    transition: drag.active ? 'none' : 'transform .25s ease-out',
  }
  const likeOpacity = Math.min(Math.max(x / THRESHOLD, 0), 1)
  const nopeOpacity = Math.min(Math.max(-x / THRESHOLD, 0), 1)

  return (
    <div
      className={`swipe-card absolute inset-0 overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-berry/20 ring-4 ring-white ${isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
      style={style}
      onPointerDown={(e) => { if (!isTop) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, y: e.clientY }; setDrag({ x: 0, y: 0, active: true }) }}
      onPointerMove={(e) => { if (drag.active) setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, active: true }) }}
      onPointerCancel={() => setDrag({ x: 0, y: 0, active: false })}
      onPointerUp={() => {
        if (!drag.active) return
        if (Math.abs(drag.x) > THRESHOLD) fly(drag.x > 0 ? 'right' : 'left')
        setDrag((d) => ({ ...d, active: false, ...(Math.abs(d.x) > THRESHOLD ? {} : { x: 0, y: 0 }) }))
      }}
    >
      <div className="relative">
        <RecipeHero recipe={recipe} />
        <span className="absolute left-5 top-5 -rotate-12 rounded-xl border-4 border-emerald-500 bg-white/80 px-3 py-1 text-2xl font-black text-emerald-500" style={{ opacity: likeOpacity }}>YUM ♥</span>
        <span className="absolute right-5 top-5 rotate-12 rounded-xl border-4 border-rose-500 bg-white/80 px-3 py-1 text-2xl font-black text-rose-500" style={{ opacity: nopeOpacity }}>NOPE</span>
        {shared.length > 0 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-sky px-3 py-1 text-xs font-bold text-white shadow">
            🔁 Reuses {shared.length} of your saved ingredients
          </span>
        )}
      </div>
      <div className="space-y-3 p-5">
        <div className="flex items-center gap-2 text-sm text-ink/70">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-berry-soft">👩‍🍳</span>
          {recipe.author} <span className="text-sky">✔</span>
        </div>
        <h2 className="text-2xl font-black leading-tight">{recipe.title}</h2>
        <MetaPills recipe={recipe} />
        <p className="text-sm text-ink/75">{recipe.description}</p>
        <div className="flex flex-wrap gap-1 text-xs">
          {recipe.ingredients.filter((i) => !i.pantry).map((i) => (
            <span key={i.id} className={`rounded-full px-2 py-0.5 ${shared.includes(i.name) ? 'bg-sky-soft font-bold text-sky-800' : 'bg-gray-100'}`}>{i.emoji} {i.name}</span>
          ))}
        </div>
      </div>
    </div>
  )
}

export function SwipeDeck({ deck, saved, onLike, onSkip, onDone, onResetSkipped, skippedCount, onOpen, paused }: {
  deck: Recipe[]; saved: Recipe[]; onLike: (r: Recipe) => void; onSkip: (r: Recipe) => void; onDone: () => void; onResetSkipped: () => void; skippedCount: number
  onOpen: (r: Recipe) => void; paused: boolean
}) {
  const top = deck[0]
  const handle = useCallback((dir: 'left' | 'right') => {
    if (!top) return
    if (dir === 'right') onLike(top)
    else onSkip(top)
  }, [top, onLike, onSkip])

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-[560px] w-full max-w-sm">
        {deck.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 rounded-[2rem] bg-white/80 p-8 text-center shadow-xl">
            <span className="text-6xl">🎉</span>
            <h2 className="text-xl font-black">You've seen every matching meal</h2>
            <p className="text-sm text-ink/60">You saved {saved.length} meals. Ready to plan your week?</p>
            {skippedCount > 0 && <button className="text-sm font-bold text-berry underline" onClick={onResetSkipped}>Show the {skippedCount} skipped meals again</button>}
          </div>
        ) : (
          deck.slice(0, 2).reverse().map((r) => <SwipeCard key={r.id} recipe={r} saved={saved} isTop={r.id === top.id} paused={paused} onSwipe={handle} />)
        )}
      </div>

      {top && (
        <div className="flex items-center gap-5">
          <button aria-label="Skip" onClick={() => window.dispatchEvent(new CustomEvent('deck-swipe', { detail: 'left' }))}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-2xl text-rose-500 shadow-lg transition hover:scale-110 active:scale-95">✕</button>
          <button aria-label="Like" onClick={() => window.dispatchEvent(new CustomEvent('deck-swipe', { detail: 'right' }))}
            className="flex h-20 w-20 items-center justify-center rounded-full bg-berry text-4xl text-white shadow-xl shadow-berry/40 transition hover:scale-110 active:scale-95">♥</button>
          <button aria-label="Done" onClick={onDone}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-sky text-xl text-white shadow-lg transition hover:scale-110 active:scale-95" title="Go to saved meals">🔖</button>
        </div>
      )}
      {top && <button onClick={() => onOpen(top)} className="text-sm font-bold text-berry underline">📖 See the full recipe and listen to it</button>}
      <p className="text-xs text-ink/50">Drag the card, tap the buttons, or use ← / → keys · {deck.length} meals left · {saved.length} saved</p>
    </div>
  )
}
