import { describe, expect, it } from 'vitest'
import { budgetOf, gradeSummary, habitStats, history, money, overall } from './stats'
import { columns, entriesBetween, occurrences, reminders } from './agenda'
import { addMonths, monthGrid, startOfWeek, weekday } from './dates'
import { emptyData } from './defaults'
import type { CalEvent, GradeItem, Habit, HabitLog, Subject, Transaction } from './types'

const g = (weight: number, score: number | null, max_score = 10) => ({ weight, score, max_score }) as GradeItem
const ev = (o: Partial<CalEvent>) => ({ id: 'e', title: 'x', repeat: 'no', repeat_until: null, start_time: null, end_time: null, remind_minutes: null, location: '', area: 'personal', subject_id: null, ...o }) as CalEvent
const tx = (kind: string, amount: number, date: string, category = 'Otros') => ({ kind, amount, date, category }) as Transaction

describe('fechas', () => {
  it('la semana empieza en lunes', () => { expect(weekday('2026-12-28')).toBe(0); expect(startOfWeek('2027-01-03')).toBe('2026-12-28') })
  it('sumar meses respeta el último día', () => { expect(addMonths('2027-01-31', 1)).toBe('2027-02-28'); expect(addMonths('2026-01-15', -1)).toBe('2025-12-15') })
  it('la cuadrícula cubre el mes completo', () => { const m = monthGrid('2027-02-10'); expect(m).toHaveLength(28); expect(monthGrid('2027-05-01')).toHaveLength(42) })
})
describe('calificaciones', () => {
  it('pondera y calcula la nota que falta', () => {
    const s = gradeSummary([g(30, 8), g(20, 18, 20), g(50, null)], 10, 7)
    expect(s.average).toBe(8.4); expect(s.accumulated).toBe(4.2); expect(s.needed).toBe(5.6); expect(s.outcome).toBe('posible')
  })
  it('avisa meta imposible, lograda y sin pendientes', () => {
    expect(gradeSummary([g(80, 3)], 10, 9).outcome).toBe('imposible')
    expect(gradeSummary([g(80, 10)], 10, 7).outcome).toBe('lograda')
    expect(gradeSummary([g(100, 6)], 10, 7).outcome).toBe('sin-pendiente')
  })
  it('sin notas no inventa promedio; sin porcentajes usa promedio simple', () => {
    expect(gradeSummary([g(50, null)], 10, null).average).toBeNull()
    expect(gradeSummary([g(0, 8), g(0, 6)], 10, null).average).toBe(7)
  })
  it('promedio general por créditos', () => {
    const s = [{ id: 'a', credits: 3 }, { id: 'b', credits: 1 }] as Subject[]
    const i = [{ ...g(10, 10), subject_id: 'a' }, { ...g(10, 6), subject_id: 'b' }]
    expect(overall(s, i, 10)).toBe(9)
    expect(overall([s[0], { id: 'b', credits: null } as Subject], i, 10)).toBe(8)
  })
})
describe('agenda', () => {
  it('repite cada semana y se detiene en su fecha final', () =>
    expect(occurrences(ev({ date: '2026-12-01', repeat: 'semanal', repeat_until: '2026-12-20' }), '2026-12-07', '2026-12-31')).toEqual(['2026-12-08', '2026-12-15']))
  it('mensual del 31 no se corre de día', () =>
    expect(occurrences(ev({ date: '2027-01-31', repeat: 'mensual' }), '2027-02-01', '2027-03-31')).toEqual(['2027-02-28', '2027-03-31']))
  it('no aparece antes de empezar', () => expect(occurrences(ev({ date: '2027-01-10', repeat: 'diario' }), '2027-01-01', '2027-01-11')).toEqual(['2027-01-10', '2027-01-11']))
  it('las clases respetan el semestre', () => {
    const d = emptyData()
    d.subjects = [{ id: 's', name: 'Taller', archived: false } as Subject]
    d.class_slots = [{ id: 'c', subject_id: 's', weekday: 2, start_time: '08:00', end_time: '10:00', room: '', created_at: '' }]
    const p = { semester_start: '2027-01-10', semester_end: '2027-01-20' } as never
    expect(entriesBetween(d, p, '2027-01-01', '2027-01-31').map((e) => e.date)).toEqual(['2027-01-13', '2027-01-20'])
  })
  it('separa en columnas lo que se cruza', () => {
    const r = columns([{ start: 0, end: 60 }, { start: 30, end: 90 }, { start: 90, end: 120 }])
    expect(r.map((x) => [x.col, x.cols])).toEqual([[0, 2], [1, 2], [0, 1]])
  })
  it('calcula el momento del aviso', () => {
    const d = emptyData(); d.events = [ev({ date: '2027-01-02', start_time: '10:00', remind_minutes: 60 })]
    expect(new Date(reminders(d, null, '2027-01-01')[0].when).getHours()).toBe(9)
  })
})
describe('finanzas', () => {
  const all = [tx('ingreso', 100.1, '2026-11-05'), tx('gasto', 0.2, '2026-12-01', 'Comida'), tx('gasto', 0.1, '2026-12-02', 'Comida'), tx('ahorro', 20, '2026-12-03')]
  it('disponible = ingresos − gastos − ahorro, sin errores de decimales', () => {
    const m = money(all, '2026-12-15'); expect(m.available).toBe(79.8); expect(m.spent).toBe(0.3); expect(m.income).toBe(0); expect(m.categories).toEqual([{ name: 'Comida', amount: 0.3 }])
  })
  it('historial en orden y presupuesto por mes', () => {
    expect(history(all, '2026-12-31', 2).map((h) => h.income)).toEqual([100.1, 0])
    expect(budgetOf([{ month: '2026-12-01', category: 'total', amount: 5 } as never], '2026-12-20', 'total')?.amount).toBe(5)
  })
})
describe('hábitos', () => {
  const h = { id: 'h', days: [0, 1, 2, 3, 4], created_at: '2026-12-01T17:00:00Z' } as Habit
  const l = (...d: string[]) => d.map((date) => ({ habit_id: 'h', date }) as HabitLog)
  it('la racha salta días libres y perdona el día en curso', () =>
    // jue 24, vie 25 hechos; sáb/dom no tocan; lunes 28 aún sin marcar
    expect(habitStats(h, l('2026-12-24', '2026-12-25'), '2026-12-28').streak).toBe(2))
  it('se rompe si faltó un día que tocaba', () => expect(habitStats(h, l('2026-12-22', '2026-12-24'), '2026-12-24').streak).toBe(1))
  it('mejor racha', () => expect(habitStats(h, l('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-07'), '2026-12-28').best).toBe(3))
})
