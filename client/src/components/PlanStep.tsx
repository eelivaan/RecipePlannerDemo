import type { PlanDay, Preferences, Recipe } from '../types.ts'
import { DAYS, ingredientUsage } from '../lib/planner.ts'
import { Card, GhostButton, PrimaryButton, RecipeHero, SectionTitle } from './ui.tsx'

function Stat({ value, label, tone = 'text-berry' }: { value: number | string; label: string; tone?: string }) {
  return (
    <Card className="!p-4 text-center">
      <div className={`text-3xl font-black ${tone}`}>{value}</div>
      <div className="text-xs font-semibold text-ink/60">{label}</div>
    </Card>
  )
}

export function PlanStep({ plan, prefs, onRegenerate, onShopping, onOpen }: {
  plan: PlanDay[]; prefs: Preferences; onRegenerate: () => void; onShopping: () => void; onOpen: (r: Recipe) => void
}) {
  const usage = ingredientUsage(plan)
  const reused = usage.filter((u) => u.recipes.length > 1)
  const singleUse = usage.filter((u) => u.recipes.length === 1)
  const distinctMeals = new Set(plan.map((p) => p.recipe.id)).size

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black">Your week 📅</h2>
        <div className="flex gap-2">
          <GhostButton onClick={onRegenerate}>🔀 Regenerate</GhostButton>
          <PrimaryButton onClick={onShopping}>🛒 Shopping list →</PrimaryButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat value={distinctMeals} label="different meals" />
        <Stat value={usage.length} label="ingredients to cover the week" tone="text-ink" />
        <Stat value={reused.length} label="ingredients reused in 2+ meals" tone="text-sky" />
        <Stat value={usage.filter((u) => prefs.atHome.includes(u.ingredient.id)).length} label="used from your fridge" tone="text-emerald-500" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {plan.map((p, i) => {
          const shared = p.recipe.ingredients.filter((ing) => reused.some((u) => u.ingredient.id === ing.id))
          return (
            <div key={i} className="animate-pop overflow-hidden rounded-3xl bg-white shadow-lg shadow-berry/10">
              <div className="flex items-center justify-between bg-berry px-3 py-1.5 text-sm font-black text-white">
                {p.day} {p.repeat && <span className="rounded-full bg-white/25 px-2 text-[10px]">♻ leftovers-style repeat</span>}
              </div>
              <button type="button" onClick={() => onOpen(p.recipe)} aria-label={`Open ${p.recipe.title}`} className="block w-full"><RecipeHero recipe={p.recipe} size="sm" /></button>
              <div className="space-y-1.5 p-3">
                <h3 className="text-sm font-extrabold leading-tight"><button type="button" onClick={() => onOpen(p.recipe)} className="text-left hover:text-berry">{p.recipe.title}</button></h3>
                <p className="text-xs text-ink/60">⏱ {p.recipe.minutes} min · 👥 {prefs.people}</p>
                <div className="flex flex-wrap gap-1">
                  {shared.map((s) => <span key={s.id} title={`${s.name} is used in other meals this week`} className="rounded-full bg-sky-soft px-1.5 text-xs">{s.emoji}</span>)}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <Card>
        <SectionTitle hint="Each row is one ingredient you buy once and use across the week. Fewer single-use items means less waste.">
          🔁 How ingredients are reused
        </SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink/50">
                <th className="py-1 font-semibold">Ingredient</th>
                {DAYS.map((d) => <th key={d} className="w-12 text-center font-semibold">{d}</th>)}
                <th className="text-right font-semibold">Meals</th>
              </tr>
            </thead>
            <tbody>
              {reused.map((u) => (
                <tr key={u.ingredient.id} className="border-t border-berry-soft">
                  <td className="py-1.5 font-semibold" title={u.recipes.join(', ')}>
                    {u.ingredient.emoji} {u.ingredient.name}
                    {prefs.atHome.includes(u.ingredient.id) && <span className="ml-1 rounded-full bg-emerald-100 px-1.5 text-[10px] text-emerald-700">in fridge</span>}
                  </td>
                  {DAYS.map((_, i) => (
                    <td key={i} className="text-center">
                      {u.days.includes(i) ? <span className="inline-block h-4 w-4 rounded-full bg-gradient-to-br from-berry to-sky" /> : <span className="text-ink/15">·</span>}
                    </td>
                  ))}
                  <td className="text-right font-black text-sky">{u.recipes.length}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {singleUse.length > 0 && (
          <p className="mt-3 text-xs text-ink/60">
            <span className="font-bold text-ink">Used in only one meal:</span> {singleUse.map((u) => `${u.ingredient.emoji} ${u.ingredient.name}`).join(', ')}
            {' '}<span className="italic">(swipe more meals that use these to cut waste)</span>
          </p>
        )}
      </Card>
    </div>
  )
}
