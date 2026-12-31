import type { GradeItem, Grading, Slot, Subject } from './types'
import { gradeSummary, overallOf } from './stats'
import { dec } from './labels'

/**
 * Calificación por cortes de la UTEQ: primer corte 35%, segundo corte 35% y examen final 30%.
 * Cada corte se compone de trabajos autónomos, prácticas experimentales y evaluaciones.
 */
export type Term = 'c1' | 'c2'
export const TERMS = [['c1', 'Primer corte', 35], ['c2', 'Segundo corte', 35]] as const
export const PARTS = [['a', 'Trabajos autónomos', 35], ['p', 'Prácticas experimentales', 35], ['e', 'Evaluaciones', 30]] as const
export const EXAM = 30
/** Lo máximo que se puede llevar acumulado antes del examen: 7 si la nota es sobre 10. */
export const accMax = (scale: number) => ((100 - EXAM) / 100) * scale

const E = 1e-6
/** Lo que falta se redondea hacia arriba: con 6,88 cuando hacían falta 6,8834 no se aprueba. */
export const ceil2 = (n: number) => Math.ceil(n * 100 - E) / 100
/** La nota final hacia abajo: un 6,999 nunca se muestra como 7. */
export const floor2 = (n: number) => Math.floor(n * 100 + E) / 100
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/** `done` va de 0 a 1: cuánto de esa parte ya tiene nota. */
export interface Piece { value: number | null; done: number; direct: boolean }
const EMPTY: Piece = { value: null, done: 0, direct: false }

/** Una parte del corte: manda la nota escrita; si no hay, sale de sus actividades. */
export function partOf(slot: Slot, g: Grading, items: GradeItem[], scale: number): Piece {
  const typed = g.scores?.[slot]
  if (typed != null) return { value: typed, done: 1, direct: true }
  const list = items.filter((i) => i.slot === slot)
  if (!list.length) return EMPTY
  // Sin pesos, todas valen lo mismo.
  const weighted = list.some((i) => i.weight > 0), w = (i: GradeItem) => (weighted ? i.weight : 1)
  const total = weighted ? Math.max(100, list.reduce((a, i) => a + i.weight, 0)) : list.length
  const scored = list.filter((i) => i.score != null), got = scored.reduce((a, i) => a + w(i), 0)
  if (!got) return EMPTY
  const value = (scored.reduce((a, i) => a + w(i) * (i.score! / i.max_score), 0) / got) * scale
  return { value: Math.min(scale, value), done: Math.min(1, got / total), direct: false }
}
/** Un corte: manda la nota que publica el SGA; si no hay, sale de sus tres partes. */
export function termOf(term: Term, g: Grading, items: GradeItem[], scale: number): Piece {
  const typed = g.scores?.[term]
  if (typed != null) return { value: typed, done: 1, direct: true }
  let done = 0, sum = 0
  for (const [k, , weight] of PARTS) { const p = partOf(`${term}${k}`, g, items, scale); if (p.value != null) { done += (weight / 100) * p.done; sum += (weight / 100) * p.done * p.value } }
  if (!done) return EMPTY
  const closed = done > 1 - E
  return { value: closed ? round2(sum) : sum / done, done: closed ? 1 : done, direct: false }
}

export type Outcome = 'vacia' | 'aprobada' | 'supletorio' | 'reprobada' | 'lograda' | 'posible' | 'imposible'
export interface Course {
  terms: Record<Term, Piece>; exam: number | null
  earned: number          // puntos ya ganados de la nota final
  pending: number         // % de la nota final que falta calificar en los cortes
  graded: number          // % de la nota final ya calificado
  average: number | null  // promedio de lo calificado
  max: number             // la nota final más alta que todavía se puede alcanzar
  final: number | null    // solo cuando todo está calificado
  base: number            // puntos que traen los cortes, sin el examen
  retake: Retake | null   // solo si con el examen dado no llegó a aprobar
  outcome: Outcome
}
/** El supletorio: `before` es la nota final con el examen; `need`, el mínimo para aprobar. */
export interface Retake { before: number; need: number; score: number | null }
export function courseOf(g: Grading, items: GradeItem[], scale: number, target: number, pass = target): Course {
  const terms = { c1: termOf('c1', g, items, scale), c2: termOf('c2', g, items, scale) }, exam = g.scores?.ex ?? null, acc = g.scores?.acc
  let earned = 0, graded = 0
  for (const [k, , weight] of TERMS) { const t = terms[k]; if (t.value != null) { earned += (weight / 100) * t.done * t.value; graded += weight * t.done } }
  // La nota final actual manda sobre los cortes: ya los trae sumados.
  if (acc != null) { earned = acc; graded = 100 - EXAM }
  const pending = TERMS[0][2] + TERMS[1][2] - graded
  const base = earned
  if (exam != null) { earned += (EXAM / 100) * exam; graded += EXAM }
  const left = 100 - graded, max = earned + (left / 100) * scale
  // Con todo calificado y sin llegar a aprobar, el supletorio reemplaza al examen, pero la nota final no pasa del mínimo.
  let retake: Retake | null = null
  if (exam != null && left < E && earned < pass - E) {
    const score = g.scores?.su ?? null
    retake = { before: floor2(earned), need: Math.max(0, ceil2((pass - base) / (EXAM / 100))), score }
    if (score != null) earned = Math.min(pass, base + (EXAM / 100) * score)
  }
  const outcome: Outcome = retake ? (earned >= pass - E ? 'aprobada' : retake.score == null && retake.need <= scale ? 'supletorio' : 'reprobada') : !graded ? 'vacia' : left < E ? (earned >= target - E ? 'aprobada' : 'reprobada') : earned >= target - E ? 'lograda' : max < target - E ? 'imposible' : 'posible'
  return { terms, exam, base, retake, earned, pending: pending < E ? 0 : pending, graded, average: graded ? round2((earned / graded) * 100) : null, max: floor2(max), final: left < E ? floor2(earned) : null, outcome }
}
/** Mínimo en el examen para llegar a la meta, si en lo que falta de los cortes se saca `rest`. 0 = ya llega. */
export const examNeeded = (c: Course, target: number, rest = 0) => Math.max(0, ceil2((target - c.earned - (c.pending / 100) * rest) / (EXAM / 100)))
/** Promedio que hace falta en lo pendiente de los cortes, cuando el examen ya tiene nota. */
export const termsNeeded = (c: Course, target: number) => Math.max(0, ceil2(((target - c.earned) / c.pending) * 100))
/** Nota final con unas notas supuestas. */
export const finalWith = (c: Course, rest: number, exam: number) => floor2(c.earned + (c.pending / 100) * rest + (c.exam == null ? (EXAM / 100) * exam : 0))

/** Consejos que salen de sus propias notas, del más al menos importante. */
export function advice(c: Course, g: Grading, items: GradeItem[], scale: number, target: number): string[] {
  const out: string[] = []
  if (c.outcome === 'vacia' || c.outcome === 'aprobada' || c.outcome === 'supletorio' || c.outcome === 'reprobada') return out
  if (c.outcome === 'imposible') return [`Aun con ${dec(scale)} en todo lo que falta llegarías a ${dec(c.max)}. Habla con tu docente cuanto antes para saber qué opciones tienes.`]
  if (c.outcome === 'lograda') return [`Ya tienes los puntos. Lo que falta puede subir tu nota final hasta ${dec(c.max)}.`]
  if (c.exam == null && !c.pending) {
    const n = examNeeded(c, target)
    out.push(n >= scale * .85 ? 'Es una nota alta. Reparte el repaso en varios días y empieza por los temas que más te cuestan.' : n >= scale * .6 ? 'Es alcanzable con repaso constante. Aprovecha para despejar dudas antes del examen.' : 'Vas con ventaja. Repasa lo esencial y no lo dejes para la última noche.')
  }
  if (c.pending) {
    const left = TERMS.flatMap(([t, term, tw]) => c.terms[t].direct ? [] : PARTS.map(([p, part, pw]) => ({ t, term, part, weight: (tw * pw * (1 - partOf(`${t}${p}`, g, items, scale).done)) / 100 }))).filter((x) => x.weight > E)
    const whole = TERMS.find(([t]) => c.terms[t].value == null)
    if (whole && c.exam == null) out.push(`Cada punto que subas en el ${whole[1].toLowerCase()} baja cerca de ${dec(round2(whole[2] / EXAM))} lo que necesitas en el examen.`)
    const top = Math.max(...left.map((x) => x.weight)), best = left.filter((x) => x.t === left.find((y) => y.weight > top - E)!.t && x.weight > top - E)
    out.push(`Lo que más pesa de lo que falta en el ${best[0].term.toLowerCase()}: ${best.map((x) => x.part.toLowerCase()).join(' y ')} (${dec(round2(top))}% de la nota final${best.length > 1 ? ' cada una' : ''}).`)
  }
  if (g.scores?.acc != null) return out
  const known = TERMS.flatMap(([t, term]) => PARTS.map(([p, part]) => ({ term, part, v: partOf(`${t}${p}`, g, items, scale).value }))).filter((x) => x.v != null) as { term: string; part: string; v: number }[]
  const low = [...known].sort((a, b) => a.v - b.v)[0]
  if (known.length > 1 && low.v < target && c.average != null && c.average - low.v >= scale * .05) out.push(`Tu punto más bajo: ${low.part.toLowerCase()} del ${low.term.toLowerCase()} (${dec(round2(low.v))}). Es lo primero que conviene reforzar.`)
  return out
}

/** Una materia usa cortes salvo que ya tuviera su propia tabla o la haya elegido. */
export const modeOf = (s: Subject, items: GradeItem[]) => s.grading?.mode ?? (items.some((i) => !i.slot) ? 'libre' : 'cortes')
/** Promedio y porcentaje calificado de una materia, use la forma que use. `items` son solo los suyos. */
export function subjectGrade(s: Subject, items: GradeItem[], scale: number, pass: number): { average: number | null; graded: number; course: Course | null } {
  const target = s.target_grade ?? pass
  if (modeOf(s, items) === 'cortes') { const c = courseOf(s.grading ?? {}, items, scale, target, pass); return { average: c.average, graded: round2(c.graded), course: c } }
  const g = gradeSummary(items.filter((i) => !i.slot), scale, target)
  return { average: g.average, graded: g.graded, course: null }
}
export const overall = (subjects: Subject[], items: GradeItem[], scale: number, pass: number) =>
  overallOf(subjects.map((s) => ({ credits: s.credits, average: subjectGrade(s, items.filter((i) => i.subject_id === s.id), scale, pass).average })))
