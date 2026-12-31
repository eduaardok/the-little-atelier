import { describe, expect, it } from 'vitest'
import { advice, courseOf, examNeeded, finalWith, forecast, modeOf, openOf, overall, partOf, subjectGrade, termNeed, termsNeeded } from './grades'
import type { GradeItem, Grading, Slot, Subject } from './types'

const it1 = (slot: Slot | null, score: number | null, weight = 0, max_score = 10) => ({ slot, score, weight, max_score }) as GradeItem
const c = (scores: Grading['scores'], items: GradeItem[] = [], target = 7) => courseOf({ scores }, items, 10, target)

describe('calificación por cortes', () => {
  it('mínimo en el examen con los dos cortes cerrados', () => {
    expect(examNeeded(c({ c1: 8, c2: 8 }), 7)).toBe(4.67)
    expect(examNeeded(c({ c1: 7, c2: 7 }), 7)).toBe(7)
    expect(examNeeded(c({ c1: 9, c2: 9 }), 7)).toBe(2.34)
    expect(examNeeded(c({ c1: 6, c2: 6 }), 7)).toBe(9.34)
  })
  it('redondea a favor de aprobar: el mínimo siempre alcanza y una centésima menos no', () => {
    for (let a = 580; a <= 990; a += 7) for (let b = 580; b <= 990; b += 13) {
      const x = c({ c1: a / 100, c2: b / 100 }), n = examNeeded(x, 7)
      expect(c({ c1: a / 100, c2: b / 100, ex: n }).outcome).toBe('aprobada')
      if (n > 0) expect(c({ c1: a / 100, c2: b / 100, ex: n - 0.01 }).outcome).not.toBe('aprobada')
    }
  })
  it('un 6,999 no se muestra como 7', () => {
    expect(examNeeded(c({ c1: 7, c2: 7.1 }), 7)).toBe(6.89)
    const x = c({ c1: 7, c2: 7.1, ex: 6.88 }); expect(x.final).toBe(6.99); expect(x.outcome).toBe('supletorio')
  })
  it('reconoce lo imposible, lo ya logrado y lo vacío', () => {
    expect(c({ c1: 5.7, c2: 5.7 }).outcome).toBe('imposible')
    expect(c({ c1: 5.72, c2: 5.72 }).outcome).toBe('posible')
    const top = c({ c1: 10, c2: 10 }); expect(top.outcome).toBe('lograda'); expect(examNeeded(top, 7)).toBe(0)
    expect(c({}).outcome).toBe('vacia'); expect(c({}).average).toBeNull()
  })
  it('con el segundo corte pendiente, depende de lo que saque en él', () => {
    const x = c({ c1: 8 }); expect(x.pending).toBe(35)
    expect(examNeeded(x, 7, 8)).toBe(4.67); expect(examNeeded(x, 7, 6)).toBe(7); expect(finalWith(x, 8, 10)).toBe(8.6)
  })
  it('con el examen dado y un corte pendiente, dice cuánto falta en el corte', () => expect(termsNeeded(c({ c1: 8, ex: 7 }), 7)).toBe(6))
  it('arma el corte con sus partes 35/35/30', () => {
    const x = c({ c1a: 9, c1p: 8, c1e: 7 }); expect(x.terms.c1).toMatchObject({ value: 8.1, done: 1 }); expect(x.pending).toBe(35)
    const half = c({ c1a: 9 }); expect(half.terms.c1.value).toBeCloseTo(9); expect(half.terms.c1.done).toBeCloseTo(0.35); expect(half.average).toBe(9)
  })
  it('arma cada parte con sus actividades, con pesos o sin ellos', () => {
    expect(partOf('c1a', {}, [it1('c1a', 10), it1('c1a', 6)], 10)).toMatchObject({ value: 8, done: 1 })
    expect(partOf('c1a', {}, [it1('c1a', 10, 75), it1('c1a', 3, 25, 5)], 10)).toMatchObject({ value: 9, done: 1 })
    expect(partOf('c1a', {}, [it1('c1a', 10, 40), it1('c1a', null, 60)], 10)).toMatchObject({ value: 10, done: 0.4 })
    expect(partOf('c1a', {}, [it1('c1p', 10)], 10).value).toBeNull()
  })
  it('la nota del SGA manda sobre las partes, y la de la parte sobre las actividades', () => {
    expect(c({ c1: 7.5, c1a: 10 }).terms.c1).toMatchObject({ value: 7.5, direct: true })
    expect(partOf('c1a', { scores: { c1a: 6 } }, [it1('c1a', 10)], 10).value).toBe(6)
  })
  it('con la nota final actual calcula directo el mínimo, y manda sobre los cortes', () => {
    expect(examNeeded(c({ acc: 5.6 }), 7)).toBe(4.67); expect(examNeeded(c({ acc: 4.93 }), 7)).toBe(6.9)
    expect(c({ acc: 4 }).outcome).toBe('posible'); expect(examNeeded(c({ acc: 4 }), 7)).toBe(10); expect(c({ acc: 3.99 }).outcome).toBe('imposible'); expect(c({ acc: 7 }).outcome).toBe('lograda')
    expect(c({ acc: 5.6, c1: 2, c1a: 1 })).toMatchObject({ earned: 5.6, pending: 0, average: 8 }); expect(c({ acc: 5.6, ex: 4.67 })).toMatchObject({ outcome: 'aprobada', final: 7 })
    expect(c({ acc: 0 }).outcome).toBe('imposible')
  })
  it('si con el examen no aprueba, calcula el supletorio y topa la nota en 7', () => {
    const x = c({ acc: 5, ex: 5 }); expect(x).toMatchObject({ outcome: 'supletorio', final: 6.5, retake: { before: 6.5, need: 6.67, score: null } })
    expect(c({ acc: 5, ex: 5, su: 10 })).toMatchObject({ outcome: 'aprobada', final: 7, average: 7 })
    expect(c({ acc: 5, ex: 5, su: 6.67 })).toMatchObject({ outcome: 'aprobada', final: 7 })
    expect(c({ acc: 5, ex: 5, su: 6.66 })).toMatchObject({ outcome: 'reprobada', final: 6.99 })
    expect(c({ c1: 6, c2: 6, ex: 6 })).toMatchObject({ outcome: 'supletorio', retake: { before: 6, need: 9.34 } })
  })
  it('los consejos nunca mencionan el supletorio', () => { for (const x of [{ c1: 6, c2: 6 }, { c1: 5, c2: 5 }, { c1: 8 }, { acc: 5, ex: 5 }]) expect(advice(c(x), { scores: x }, [], 10, 7).join(' ')).not.toMatch(/supletorio/i) })
  it('no hay supletorio si aprobó, si falta un corte o si ni con 10 alcanza', () => {
    expect(c({ acc: 5, ex: 7, su: 3 })).toMatchObject({ outcome: 'aprobada', final: 7.1, retake: null })
    expect(c({ c1: 5, ex: 2 }).retake).toBeNull(); expect(c({ acc: 5, su: 9 })).toMatchObject({ retake: null, outcome: 'posible' })
    expect(c({ acc: 3.5, ex: 9 })).toMatchObject({ outcome: 'reprobada', retake: { need: 11.67 } })
  })
  it('el supletorio mira el mínimo para aprobar, no la meta', () => {
    const goal = (scores: Grading['scores']) => courseOf({ scores }, [], 10, 9, 7)
    expect(goal({ acc: 5.6, ex: 8 })).toMatchObject({ outcome: 'reprobada', final: 8, retake: null })
    expect(goal({ acc: 5, ex: 5 })).toMatchObject({ outcome: 'supletorio', retake: { need: 6.67 } }); expect(goal({ acc: 5, ex: 5, su: 9 })).toMatchObject({ outcome: 'aprobada', final: 7 })
  })
  it('un cero cuenta como nota', () => { const x = c({ c1: 0, c2: 10 }); expect(x.average).toBe(5); expect(x.outcome).toBe('imposible') })
  it('conserva la tabla libre de quien ya la usaba', () => {
    const s = { credits: null, target_grade: null } as Subject
    expect(modeOf(s, [])).toBe('cortes'); expect(modeOf(s, [it1(null, 8, 50)])).toBe('libre')
    expect(modeOf({ ...s, grading: { mode: 'cortes' } }, [it1(null, 8, 50)])).toBe('cortes')
    expect(subjectGrade(s, [it1(null, 8, 50)], 10, 7)).toMatchObject({ average: 8, graded: 50, course: null })
  })
  it('promedio general por créditos', () => {
    const s = [{ id: 'a', credits: 3 }, { id: 'b', credits: 1, grading: { scores: { c1: 6 } } }] as Subject[], i = [{ ...it1(null, 10, 10), subject_id: 'a' }]
    expect(overall(s, i, 10, 7)).toBe(9); expect(overall([s[0], { ...s[1], credits: null }], i, 10, 7)).toBe(8)
  })
  it('aconseja según sus notas', () => {
    const say = (scores: Grading['scores']) => advice(c(scores), { scores }, [], 10, 7).join(' ')
    expect(say({ c1: 6, c2: 6 })).toMatch(/nota alta/); expect(say({ c1: 5, c2: 5 })).toMatch(/docente/)
    expect(say({ c1a: 9, c1p: 8, c1e: 5 })).toMatch(/evaluaciones del primer corte \(5\)/)
    expect(say({ c1: 8 })).toMatch(/segundo corte.*12,25%.*cada una/); expect(say({})).toBe('')
  })
})

/** Un corte real del SGA, con los grupos y pesos que puso el docente. */
describe('ponderaciones propias', () => {
  const groups: Grading['groups'] = {
    c1p: [{ id: 'ex', name: 'Exposiciones', weight: 29 }, { id: 'pr', name: 'Práctica experimental', weight: 71 }],
    c1a: [{ id: 'ta', name: 'Tareas', weight: 50 }, { id: 'py', name: 'Proyectos', weight: 50 }],
    c1e: [{ id: 'lf', name: 'Lecciones frecuentes', weight: 50 }, { id: 'lp', name: 'Lección parcial', weight: 50 }],
  }
  const n = (slot: Slot, group_id: string, score: number | null, weight = 0) => ({ ...it1(slot, score, weight), group_id }) as GradeItem
  const sga = [n('c1p', 'ex', 9.4), n('c1p', 'pr', 9.49), n('c1p', 'pr', 9.65), n('c1a', 'ta', 8.7), n('c1a', 'ta', 10), n('c1a', 'py', 7.52), n('c1a', 'py', 10), n('c1e', 'lp', 7.44)]
  const on = (items: GradeItem[], g: Grading = { groups }) => ({ g, items, c: courseOf(g, items, 10, 7) })
  it('da lo mismo que el SGA: 9,52 y 9,06 en las partes, 7,6 en el corte y 2,66 en la nota final', () => {
    expect(partOf('c1p', { groups }, sga, 10).value).toBeCloseTo(9.52, 2); expect(partOf('c1a', { groups }, sga, 10).value).toBeCloseTo(9.055, 3)
    const { c: x } = on([...sga, n('c1e', 'lf', 0)]); expect(x.terms.c1).toMatchObject({ value: 7.6, done: 1 }); expect(x.earned).toBeCloseTo(2.66, 5)
  })
  it('lo que aún no tiene nota queda pendiente y no cuenta como cero', () => {
    const { c: x } = on(sga); expect(x.terms.c1.done).toBeCloseTo(0.85); expect(partOf('c1e', { groups }, sga, 10)).toMatchObject({ done: 0.5 })
    expect(partOf('c1e', { groups }, sga, 10).value).toBeCloseTo(7.44)
  })
  it('dentro de un grupo todas valen igual, aunque la nota traiga un peso anterior', () => expect(partOf('c1a', { groups: { c1a: [{ id: 'ta', name: 'Tareas', weight: 100 }] } }, [n('c1a', 'ta', 10, 90), n('c1a', 'ta', 6, 10)], 10).value).toBe(8))
  it('una nota sin grupo no cuenta mientras haya grupos, y sin grupos todo sigue como antes', () => {
    expect(partOf('c1a', { groups }, [it1('c1a', 3), n('c1a', 'ta', 9)], 10).value).toBe(9)
    expect(partOf('c1a', { groups: { c1a: [] } }, [n('c1a', 'ta', 9), n('c1a', 'py', 7)], 10)).toMatchObject({ value: 8, done: 1 })
  })
  it('sin pesos los grupos valen lo mismo, y si pasan de 100 se reparten', () => {
    const w = (a: number, b: number) => partOf('c1a', { groups: { c1a: [{ id: 'ta', name: 'T', weight: a }, { id: 'py', name: 'P', weight: b }] } }, [n('c1a', 'ta', 10), n('c1a', 'py', 5)], 10)
    expect(w(0, 0)).toMatchObject({ value: 7.5, done: 1 }); expect(w(150, 50)).toMatchObject({ value: 8.75, done: 1 }); expect(w(60, 20).done).toBeCloseTo(0.8)
  })
  it('lo pendiente por grupos suma lo mismo que lo pendiente de la materia', () => {
    for (const x of [on(sga), on([]), on(sga.slice(0, 3)), on(sga, { groups, scores: { c1a: 8 } }), on(sga, { groups: { ...groups, c1e: [{ id: 'lp', name: 'Lección parcial', weight: 40 }] } }), on(sga, { groups, scores: { c1: 7 } })])
      expect(openOf(x.g, x.items, 10).reduce((a, o) => a + o.weight, 0)).toBeCloseTo(x.c.pending, 6)
  })
  it('dice cuánto falta para cerrar el corte', () => {
    const { c: x } = on(sga), need = termNeed(x.terms.c1, 8)!
    const end = courseOf({ groups }, [...sga, n('c1e', 'lf', need)], 10, 7).terms.c1.value!; expect(end).toBeGreaterThanOrEqual(8)
    expect(termNeed(x.terms.c2, 7)).toBeNull(); expect(termNeed(on([...sga, n('c1e', 'lf', 9)]).c.terms.c1, 7)).toBeNull()
  })
  it('pronostica con lo más parecido que ya tiene nota', () => {
    const { c: x, g } = on(sga), f = forecast(x, g, sga, 10)!
    // Lecciones con su nota de evaluaciones (7,44); el segundo corte, igual que el primero; el examen, como sus evaluaciones.
    expect(f.terms).toEqual({ c1: 8.7, c2: 8.7 }); expect(f.exam).toBe(7.4); expect(f.final).toBe(8.32)
    expect(f.low).toBeLessThan(f.final); expect(f.high).toBeGreaterThan(f.final); expect(f.high).toBeLessThanOrEqual(x.max)
  })
  it('el pronóstico nunca sale de lo posible y desaparece cuando ya hay nota final', () => {
    for (const s of [{ c1: 0 }, { c1: 10 }, { acc: 0 }, { acc: 7 }, { c1: 6.5, ex: 3 }, { c1e: 2 }, { c1: 9.9, c2: 9.9 }] as Grading['scores'][]) {
      const x = c(s), f = forecast(x, { scores: s }, [], 10)!
      expect(f.low).toBeGreaterThanOrEqual(Math.floor(x.earned * 100) / 100 - .02); expect(f.high).toBeLessThanOrEqual(x.max + .02); expect(f.low).toBeLessThanOrEqual(f.final); expect(f.final).toBeLessThanOrEqual(f.high)
    }
    expect(forecast(c({ c1: 8, c2: 8, ex: 8 }), {}, [], 10)).toBeNull(); expect(forecast(c({}), {}, [], 10)).toBeNull()
  })
  it('aconseja por grupo y no menciona el supletorio', () => {
    const { c: x, g } = on(sga), t = advice(x, g, sga, 10, 8).join(' ')
    expect(t).toMatch(/«Lecciones frecuentes»/); expect(t).toMatch(/Para cerrar el primer corte en 8/); expect(t).toMatch(/Tu punto más bajo: «Lección parcial»/); expect(t).not.toMatch(/supletorio/i)
  })
})
