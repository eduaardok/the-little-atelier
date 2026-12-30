import type { Budget, GradeItem, Habit, HabitLog, Transaction } from './types'
import { addDays, addMonths, localDate, range, startOfMonth, weekday } from './dates'

const round = (n: number, d = 2) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d

// ───── Calificaciones ─────
export interface GradeSummary {
  average: number | null      // promedio de lo ya calificado
  accumulated: number         // puntos ya asegurados sobre la nota final
  graded: number              // % calificado
  planned: number             // % configurado en total
  needed: number | null       // nota necesaria en lo que falta
  outcome: 'sin-meta' | 'lograda' | 'posible' | 'imposible' | 'sin-pendiente'
}
export function gradeSummary(items: GradeItem[], scale: number, target: number | null): GradeSummary {
  const scored = items.filter((i) => i.score != null)
  const planned = items.reduce((a, i) => a + i.weight, 0)
  const graded = scored.reduce((a, i) => a + i.weight, 0)
  const earned = scored.reduce((a, i) => a + i.weight * (i.score! / i.max_score), 0)
  const average = !scored.length ? null
    : graded > 0 ? (earned / graded) * scale
    // Sin porcentajes todavía: promedio simple.
    : (scored.reduce((a, i) => a + i.score! / i.max_score, 0) / scored.length) * scale
  const accumulated = (earned / 100) * scale
  const left = 100 - graded
  let needed: number | null = null
  let outcome: GradeSummary['outcome'] = 'sin-meta'
  if (target != null) {
    if (accumulated >= target - 1e-9) outcome = 'lograda'
    else if (left <= 1e-9) outcome = 'sin-pendiente'
    else {
      needed = ((target - accumulated) / left) * 100
      outcome = needed > scale + 1e-9 ? 'imposible' : 'posible'
    }
  }
  return { average: average == null ? null : round(average), accumulated: round(accumulated), graded: round(graded), planned: round(planned), // Hacia arriba: redondear al más cercano podía prometer una nota que no alcanza.
    needed: needed == null ? null : Math.ceil(needed * 100 - 1e-6) / 100, outcome }
}
/** Promedio general: por créditos si todas las materias con nota los tienen; si no, simple. */
export function overallOf(list: { credits: number | null; average: number | null }[]): number | null {
  const rows = list.filter((r) => r.average != null) as { credits: number | null; average: number }[]
  if (!rows.length) return null
  const w = rows.every((r) => r.credits && r.credits > 0)
  const total = rows.reduce((a, r) => a + (w ? r.credits! : 1), 0)
  return round(rows.reduce((a, r) => a + r.average * (w ? r.credits! : 1), 0) / total)
}

// ───── Finanzas ─────
const cents = (n: number) => Math.round(n * 100)
const sum = (t: Transaction[], k: Transaction['kind']) => t.reduce((a, x) => a + (x.kind === k ? cents(x.amount) : 0), 0) / 100
export const inMonth = (t: Transaction[], month: string) => t.filter((x) => x.date.slice(0, 7) === month.slice(0, 7))
export function money(all: Transaction[], month: string) {
  const m = inMonth(all, month)
  const [income, spent, saved] = [sum(m, 'ingreso'), sum(m, 'gasto'), sum(m, 'ahorro')]
  const by = new Map<string, number>()
  for (const x of m) if (x.kind === 'gasto') by.set(x.category, (by.get(x.category) ?? 0) + cents(x.amount))
  return {
    income, spent, saved,
    available: (cents(sum(all, 'ingreso')) - cents(sum(all, 'gasto')) - cents(sum(all, 'ahorro'))) / 100,
    categories: [...by].map(([name, c]) => ({ name, amount: c / 100 })).sort((a, b) => b.amount - a.amount),
  }
}
export const history = (all: Transaction[], month: string, n = 6) =>
  Array.from({ length: n }, (_, i) => addMonths(startOfMonth(month), i - n + 1)).map((m) => { const x = inMonth(all, m); return { month: m, income: sum(x, 'ingreso'), spent: sum(x, 'gasto') } })
export const budgetOf = (b: Budget[], month: string, category: string) => b.find((x) => x.month.slice(0, 7) === month.slice(0, 7) && x.category === category)
export const savedIn = (all: Transaction[], id: string) => sum(all.filter((t) => t.savings_id === id), 'ahorro')

// ───── Hábitos ─────
export function habitStats(h: Habit, logs: HabitLog[], now: string) {
  const done = new Set(logs.filter((l) => l.habit_id === h.id).map((l) => l.date))
  const first = [localDate(h.created_at), ...done].sort()[0]
  const due = (d: string) => h.days.includes(weekday(d))
  let streak = 0
  // Hoy sin marcar no rompe la racha: el día todavía no termina.
  for (let d = done.has(now) || !due(now) ? now : addDays(now, -1); d >= first; d = addDays(d, -1)) {
    if (!due(d)) continue
    if (!done.has(d)) break
    streak++
  }
  let best = 0, run = 0
  for (let d = first; d <= now; d = addDays(d, 1)) {
    if (!due(d)) continue
    if (done.has(d)) best = Math.max(best, ++run); else if (d !== now) run = 0
  }
  const window = range(addDays(now, -29), 30).filter((d) => d >= first && due(d) && (d !== now || done.has(d)))
  const hits = window.filter((d) => done.has(d)).length
  return { done, streak, best, constancy: window.length ? Math.round((hits / window.length) * 100) : 0 }
}
/** Fracción (0–1) de hábitos cumplidos ese día, o null si no tocaba ninguno. */
export function dayBloom(habits: Habit[], logs: HabitLog[], d: string): number | null {
  const done = new Set(logs.filter((l) => l.date === d).map((l) => l.habit_id))
  const due = habits.filter((h) => done.has(h.id) || (h.days.includes(weekday(d)) && localDate(h.created_at) <= d))
  return due.length ? due.filter((h) => done.has(h.id)).length / due.length : null
}
