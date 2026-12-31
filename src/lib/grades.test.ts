import { describe, expect, it } from 'vitest'
import { advice, courseOf, examNeeded, finalWith, modeOf, overall, partOf, subjectGrade, termsNeeded } from './grades'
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
    const x = c({ c1a: 9, c1p: 8, c1e: 7 }); expect(x.terms.c1).toMatchObject({ value: 8.05, done: 1 }); expect(x.pending).toBe(35)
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
