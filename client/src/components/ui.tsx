import { useEffect, useRef, type ReactNode } from 'react'
import type { Cuisine, Recipe } from '../types.ts'

export function Chip({ active, onClick, children, tone = 'berry', title }: {
  active?: boolean; onClick?: () => void; children: ReactNode; tone?: 'berry' | 'sky' | 'red'; title?: string
}) {
  const on = { berry: 'bg-berry text-white shadow-md shadow-berry/30', sky: 'bg-sky text-white shadow-md shadow-sky/30', red: 'bg-rose-600 text-white' }[tone]
  return (
    <button type="button" title={title} onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
        active ? on : 'bg-white/90 text-ink ring-1 ring-berry/15 hover:bg-berry-soft'}`}>
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl bg-white/90 p-5 shadow-xl shadow-berry/10 ring-1 ring-white backdrop-blur ${className}`}>{children}</div>
}

export function SectionTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-3">
      <h3 className="text-lg font-extrabold">{children}</h3>
      {hint && <p className="text-sm text-ink/60">{hint}</p>}
    </div>
  )
}

/** Four-pointed sparkle (✦) used to decorate section bars. */
function Sparkle({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`pointer-events-none absolute h-6 w-6 drop-shadow ${className}`}>
      <path d="M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z"
        className="fill-berry stroke-white" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

const SPARKLE_SPOT = {
  'top-right': '-right-2.5 -top-3',
  right: '-right-3 top-1/2 -translate-y-1/2',
  left: '-left-3 top-1/2 -translate-y-1/2',
  'bottom-left': '-bottom-3 -left-2.5',
} as const

/** Full-width blue header bar for a section, with a sparkle on one corner and an optional hint below. */
export function SectionBar({ children, hint, sparkle = 'top-right' }: {
  children: ReactNode; hint?: ReactNode; sparkle?: keyof typeof SPARKLE_SPOT
}) {
  return (
    <div className="mb-3">
      <div className="relative rounded-2xl bg-sky px-4 py-2.5 shadow-md shadow-sky/30">
        <h3 className="text-base font-extrabold text-white">{children}</h3>
        <Sparkle className={SPARKLE_SPOT[sparkle]} />
      </div>
      {hint && <p className="mt-2 px-1 text-sm text-ink/60">{hint}</p>}
    </div>
  )
}

export function PrimaryButton({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="rounded-full bg-berry px-6 py-3 font-extrabold text-white shadow-lg shadow-berry/30 transition hover:bg-berry-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-40">
      {children}
    </button>
  )
}

export function GhostButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="rounded-full bg-white px-4 py-2 text-sm font-bold text-ink ring-1 ring-berry/20 transition hover:bg-berry-soft active:scale-95">
      {children}
    </button>
  )
}

const GRADIENT: Record<Cuisine, string> = {
  Italian: 'from-rose-200 via-orange-100 to-amber-100',
  Asian: 'from-amber-100 via-orange-100 to-red-200',
  Mexican: 'from-lime-100 via-yellow-100 to-amber-200',
  Mediterranean: 'from-sky-100 via-cyan-100 to-teal-200',
  Indian: 'from-orange-100 via-amber-100 to-yellow-200',
  Nordic: 'from-blue-100 via-sky-100 to-indigo-200',
}

/** Visual for a recipe: photo if the DB provides one, otherwise emoji on a cuisine gradient. */
export function RecipeHero({ recipe, size = 'lg' }: { recipe: Recipe; size?: 'lg' | 'sm' }) {
  const h = size === 'lg' ? 'h-56 text-8xl' : 'h-24 text-4xl'
  if (recipe.imageUrl) return <img src={recipe.imageUrl} alt={recipe.title} className={`${h} w-full object-cover`} draggable={false} />
  return (
    <div className={`${h} flex w-full items-center justify-center bg-gradient-to-br ${GRADIENT[recipe.cuisine]}`}>
      <span className="drop-shadow-xl">{recipe.emoji}</span>
    </div>
  )
}

export function MetaPills({ recipe }: { recipe: Recipe }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
      <span className="rounded-full bg-berry-soft px-2.5 py-1">⏱ {recipe.minutes} min</span>
      <span className="rounded-full bg-berry-soft px-2.5 py-1">🍴 {recipe.difficulty}</span>
      <span className="rounded-full bg-berry-soft px-2.5 py-1">⭐ {recipe.rating}</span>
      <span className="rounded-full bg-sky-soft px-2.5 py-1">{recipe.cuisine}</span>
    </div>
  )
}

/** Centered dialog (a bottom sheet on phones). Closes on Escape (topmost dialog only) or a click outside. */
export function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const self = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  // Registered once: re-registering on every render could drop the key press mid-dispatch
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const topmost = [...document.querySelectorAll('[role=dialog]')].at(-1)
      if (e.key === 'Escape' && topmost === self.current) close.current()
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden' // keep the page behind from scrolling
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow }
  }, [])
  return (
    <div ref={self} role="dialog" aria-modal="true" aria-label={label} onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4">
      <div onClick={(e) => e.stopPropagation()}
        className="animate-pop max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-white shadow-2xl sm:rounded-[2rem]">
        {children}
      </div>
    </div>
  )
}
