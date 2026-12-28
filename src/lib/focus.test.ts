import { describe, expect, it, vi } from 'vitest'
vi.mock('./supabase', () => ({ supabase: {} }))
import { clock, elapsedMinutes, leftOf, type Run } from './focus'

const run = (p: Partial<Run> = {}): Run => ({ id: 'a', kind: 'foco', status: 'corriendo', total: 25 * 60_000, left: 25 * 60_000, endsAt: 25 * 60_000, rest: 5, subject_id: null, task_id: null, title: '', sound: true, ...p })
describe('concentración', () => {
  it('calcula lo que falta con la hora de fin, aunque la página haya dormido', () => {
    expect(leftOf(run(), 10 * 60_000)).toBe(15 * 60_000)
    expect(leftOf(run(), 90 * 60_000)).toBe(0)
  })
  it('en pausa el tiempo no avanza', () => {
    const r = run({ status: 'pausa', left: 8 * 60_000 })
    expect(leftOf(r, 999 * 60_000)).toBe(8 * 60_000)
    expect(elapsedMinutes(r, 999 * 60_000)).toBe(17)
  })
  it('solo cuenta minutos completos', () => {
    expect(elapsedMinutes(run(), 59_000)).toBe(0)
    expect(elapsedMinutes(run(), 61_000)).toBe(1)
  })
  it('muestra el reloj sin saltarse el último segundo', () => {
    expect(clock(25 * 60_000)).toBe('25:00')
    expect(clock(400)).toBe('00:01')
    expect(clock(0)).toBe('00:00')
    expect(clock(90 * 60_000)).toBe('1:30:00')
  })
})
