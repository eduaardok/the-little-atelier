import { describe, expect, it } from 'vitest'
import { eventTitle, specialDates, specialText, turnsText } from './special'
import { entriesBetween } from './agenda'
import { emptyData } from './defaults'
import { toIcs } from './ics'
import type { CalEvent } from './types'

const ev = (o: Partial<CalEvent>) => ({ id: 'e', title: 'x', kind: 'evento', repeat: 'no', repeat_until: null, start_time: null, end_time: null, remind_minutes: null, location: '', notes: '', area: 'personal', subject_id: null, ...o }) as CalEvent
const cumple = (title: string, date: string, birth_year: number | null = null) => ev({ id: title, title, kind: 'cumple', repeat: 'anual', date, birth_year })
const of = (events: CalEvent[], now: string, birth?: { date: string; year: number | null }) => specialDates({ ...emptyData(), events }, birth, now)

describe('fechas especiales', () => {
  it('cuenta los días aunque cruce de año, y dice la edad si se sabe', () => {
    const [m] = of([cumple('Mamá', '1975-01-10', 1975)], '2026-12-30')
    expect(m).toMatchObject({ date: '2027-01-10', days: 11, turns: 52 })
    expect(specialText(m)).toBe('Faltan 11 días para el cumpleaños de Mamá'); expect(turnsText(m)).toBe('Cumple 52 años')
  })
  it('hoy, mañana y sin edad', () => {
    expect(specialText(of([cumple('Ana', '2024-12-30')], '2026-12-30')[0])).toBe('Hoy es el cumpleaños de Ana')
    const t = of([cumple('Ana', '2024-12-31')], '2026-12-30')[0]; expect(specialText(t)).toBe('Falta 1 día para el cumpleaños de Ana'); expect(turnsText(t)).toBe('')
  })
  it('al día siguiente apunta al próximo año', () => expect(of([cumple('Ana', '2024-12-29')], '2026-12-30')[0].days).toBe(364))
  it('el 29 de febrero se celebra el 28 si el año no es bisiesto', () => {
    expect(of([cumple('Leo', '2024-02-29')], '2027-01-01')[0].date).toBe('2027-02-28')
    expect(of([cumple('Leo', '2024-02-29')], '2028-01-01')[0].date).toBe('2028-02-29')
  })
  it('incluye fechas importantes y lo anual; deja fuera lo pasado y lo común', () => {
    const l = of([ev({ id: 'a', title: 'Aniversario', repeat: 'anual', date: '2020-02-14' }), ev({ id: 'b', title: 'Graduación', kind: 'fecha', date: '2027-01-05' }), ev({ id: 'c', kind: 'fecha', date: '2026-12-01' }), ev({ id: 'd', date: '2027-01-02' })], '2026-12-30')
    expect(l.map((x) => x.id)).toEqual(['b', 'a']); expect(specialText(l[0])).toBe('Faltan 6 días: Graduación')
  })
  it('su propio cumpleaños aparece en la cuenta y en la agenda', () => {
    const birth = { date: '2004-01-03', year: 2004 }, [s] = of([], '2026-12-30', birth)
    expect(specialText(s)).toBe('Faltan 4 días para tu cumpleaños'); expect(turnsText(s)).toBe('Cumples 23 años')
    expect(entriesBetween(emptyData(), { prefs: { birth } } as never, '2027-01-01', '2027-01-07')).toMatchObject([{ title: 'Tu cumpleaños', date: '2027-01-03', cake: true }])
  })
  it('el título se completa solo una vez y llega al calendario del celular', () => {
    expect(eventTitle({ kind: 'cumple', title: 'Cumpleaños de mi mamá' })).toBe('Cumpleaños de mi mamá'); expect(eventTitle({ kind: 'evento', title: 'Ana' })).toBe('Ana')
    const f = toIcs([cumple('Ana', '2024-05-02')], []); expect(f).toContain('SUMMARY:Cumpleaños de Ana'); expect(f).toContain('RRULE:FREQ=YEARLY')
  })
})
