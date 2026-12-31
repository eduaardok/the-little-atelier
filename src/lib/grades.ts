import type { GradeGroup, GradeItem, Grading, Slot, Subject } from './types'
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
/** El SGA publica cada corte con un decimal, y con ese decimal lo suma a la nota final. */
export const round1 = (n: number) => Math.round(n * 10 + E) / 10

/** `done` va de 0 a 1: cuánto de esa parte ya tiene nota. */
export interface Piece { value: number | null; done: number; direct: boolean }
const EMPTY: Piece = { value: null, done: 0, direct: false }

/** Cada grupo con su promedio simple. `share` es su peso real dentro de la parte, de 0 a 1. */
export function groupsOf(groups: GradeGroup[], items: GradeItem[], scale: number) {
  const weighted = groups.some((x) => x.weight > 0), total = weighted ? Math.max(100, groups.reduce((a, x) => a + x.weight, 0)) : groups.length
  return groups.map((x) => {
    const list = items.filter((i) => i.group_id === x.id), scored = list.filter((i) => i.score != null)
    return { ...x, items: list, share: (weighted ? x.weight : 1) / total, done: list.length ? scored.length / list.length : 0,
      value: scored.length ? Math.min(scale, (scored.reduce((a, i) => a + i.score! / i.max_score, 0) / scored.length) * scale) : null }
  })
}
/** Una parte del corte: manda la nota escrita; si no hay, sale de sus actividades. */
export function partOf(slot: Slot, g: Grading, items: GradeItem[], scale: number): Piece {
  const typed = g.scores?.[slot]
  if (typed != null) return { value: typed, done: 1, direct: true }
  const list = items.filter((i) => i.slot === slot), groups = g.groups?.[slot]
  if (groups?.length) {
    let done = 0, sum = 0
    for (const x of groupsOf(groups, list, scale)) if (x.value != null) { done += x.share * x.done; sum += x.share * x.done * x.value }
    return done > E ? { value: Math.min(scale, sum / done), done: done > 1 - E ? 1 : done, direct: false } : EMPTY
  }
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
  return { value: closed ? round1(sum) : sum / done, done: closed ? 1 : done, direct: false }
}

const list = (v: string[]) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} y ${v.at(-1)}`)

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

/** Lo que falta calificar en los cortes: por grupo si la parte los tiene; si no, por parte. `weight` es su % de la nota final. */
export interface Open { t: Term; term: string; p: string; part: string; group: string | null; weight: number; value: number | null }
export function openOf(g: Grading, items: GradeItem[], scale: number): Open[] {
  if (g.scores?.acc != null) return []
  const out: Open[] = []
  for (const [t, term, tw] of TERMS) {
    if (g.scores?.[t] != null) continue
    for (const [p, part, pw] of PARTS) {
      const slot = `${t}${p}` as Slot, x = partOf(slot, g, items, scale), all = (tw * pw) / 100, base = { t, term, p, part }
      if (x.done > 1 - E) continue
      const groups = x.direct ? [] : groupsOf(g.groups?.[slot] ?? [], items.filter((i) => i.slot === slot), scale)
      for (const y of groups) out.push({ ...base, group: y.name, weight: all * y.share * (1 - y.done), value: y.value })
      // Lo que no tiene grupo todavía: toda la parte, o los porcentajes sin repartir.
      out.push({ ...base, group: null, weight: all * (groups.length ? 1 - groups.reduce((a, y) => a + y.share, 0) : 1 - x.done), value: x.value })
    }
  }
  return out.filter((x) => x.weight > E)
}
const nameOf = (x: Open) => (x.group ? `«${x.group}»` : x.part.toLowerCase())
/** Promedio que hace falta en lo que queda de un corte para cerrarlo en `goal`. Nulo si aún no empieza o ya cerró. */
export function termNeed(p: Piece, goal: number): number | null {
  if (p.value == null || p.done > 1 - E) return null
  return Math.max(0, ceil2((goal - p.value * p.done) / (1 - p.done)))
}

export interface Forecast { terms: Record<Term, number> | null; exam: number; final: number; low: number; high: number }
/**
 * Cómo terminaría si sigue igual. Cada cosa que falta se estima con lo más parecido que ya tiene nota:
 * el mismo grupo, ese grupo en el otro corte, la misma parte y, si no hay nada de eso, su promedio.
 * `low` y `high` son lo mismo con un punto menos y un punto más en todo lo que falta.
 */
export function forecast(c: Course, g: Grading, items: GradeItem[], scale: number): Forecast | null {
  if (c.average == null || c.final != null) return null
  const mean = (v: (number | null)[]) => { const n = v.filter((x) => x != null) as number[]; return n.length ? n.reduce((a, x) => a + x, 0) / n.length : null }
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
  const partMean = (p: string) => mean(TERMS.map(([t]) => (g.scores?.[t] != null ? null : partOf(`${t}${p}` as Slot, g, items, scale).value)))
  const guess = (x: Open) => x.value ?? (x.group == null ? null : mean(TERMS.flatMap(([t]) => { const s = `${t}${x.p}` as Slot; return groupsOf(g.groups?.[s] ?? [], items.filter((i) => i.slot === s), scale).filter((y) => same(y.name, x.group!)).map((y) => y.value) }))) ?? partMean(x.p) ?? c.average!
  const acc = g.scores?.acc, open = openOf(g, items, scale), test = acc != null ? c.average : partMean('e') ?? c.average
  const at = (move: number) => {
    const to = (n: number) => Math.max(0, Math.min(scale, n + move)), exam = c.exam ?? to(test)
    if (acc != null) return { terms: null, exam, final: floor2(acc + (EXAM / 100) * exam) }
    const terms = Object.fromEntries(TERMS.map(([t, , w]) => { const p = c.terms[t]; return [t, p.done > 1 - E ? p.value! : round1((p.value ?? 0) * p.done + open.filter((x) => x.t === t).reduce((a, x) => a + (x.weight / w) * to(guess(x)), 0))] })) as Record<Term, number>
    return { terms, exam, final: floor2(TERMS.reduce((a, [t, , w]) => a + (w / 100) * terms[t], 0) + (EXAM / 100) * exam) }
  }
  const mid = at(0), step = scale / 10
  return { terms: mid.terms, exam: round1(mid.exam), final: mid.final, low: at(-step).final, high: at(step).final }
}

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
    const left = openOf(g, items, scale)
    for (const [t, term] of TERMS) {
      const n = termNeed(c.terms[t], target), one = left.filter((x) => x.t === t)
      if (n != null && n > 0 && n <= scale) out.push(`Para cerrar el ${term.toLowerCase()} en ${dec(target)}, apunta a ${dec(n)} o más en ${one.length === 1 ? nameOf(one[0]) : 'lo que falta de ese corte'}.`)
    }
    const whole = TERMS.find(([t]) => c.terms[t].value == null)
    if (whole && c.exam == null) out.push(`Cada punto que subas en el ${whole[1].toLowerCase()} baja cerca de ${dec(round2(whole[2] / EXAM))} lo que necesitas en el examen.`)
    const top = Math.max(...left.map((x) => x.weight)), best = left.filter((x) => x.t === left.find((y) => y.weight > top - E)!.t && x.weight > top - E)
    out.push(`Lo que más pesa de lo que falta en el ${best[0].term.toLowerCase()}: ${list(best.map(nameOf))} (${dec(round2(top))}% de la nota final${best.length > 1 ? ' cada una' : ''}). Un punto más ahí suma ${dec(round2(best.reduce((a, x) => a + x.weight, 0) / 100))} a tu nota final.`)
  }
  if (g.scores?.acc != null) return out
  const known = TERMS.flatMap(([t, term]) => PARTS.flatMap(([p, part]) => {
    const s = `${t}${p}` as Slot, x = partOf(s, g, items, scale), groups = x.direct ? [] : groupsOf(g.groups?.[s] ?? [], items.filter((i) => i.slot === s), scale)
    return groups.length ? groups.filter((y) => y.share > 0).map((y) => ({ term, part: `«${y.name}»`, v: y.value })) : [{ term, part: part.toLowerCase(), v: x.value }]
  })).filter((x) => x.v != null) as { term: string; part: string; v: number }[]
  const low = [...known].sort((a, b) => a.v - b.v)[0]
  if (known.length > 1 && low.v < target && c.average != null && c.average - low.v >= scale * .05) out.push(`Tu punto más bajo: ${low.part} del ${low.term.toLowerCase()} (${dec(round2(low.v))}). Es lo primero que conviene reforzar.`)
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
