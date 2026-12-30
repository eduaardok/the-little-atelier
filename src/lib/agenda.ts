import type { Area, CalEvent, Data, Profile } from './types'
import { addDays, addMonths, at, daysBetween, weekday } from './dates'
import { eventTitle, ownBirthday } from './special'

export interface Entry {
  key: string; type: 'evento' | 'clase' | 'tarea' | 'proyecto'
  id: string; date: string; start: string | null; end: string | null
  title: string; detail: string; area: Area; subjectId: string | null; done: boolean; remind: number | null; cake?: boolean
}

/** Fechas en que ocurre un evento dentro de [from, to], incluidas las repeticiones. */
export function occurrences(e: CalEvent, from: string, to: string): string[] {
  const last = e.repeat_until && e.repeat_until < to ? e.repeat_until : to
  if (e.repeat === 'no') return e.date >= from && e.date <= to ? [e.date] : []
  const out: string[] = []
  if (e.repeat === 'diario' || e.repeat === 'semanal') {
    const step = e.repeat === 'diario' ? 1 : 7
    const skip = Math.max(0, Math.ceil(daysBetween(e.date, from) / step))
    for (let d = addDays(e.date, skip * step); d <= last; d = addDays(d, step)) out.push(d)
  } else {
    const step = e.repeat === 'mensual' ? 1 : 12
    // Siempre se suma desde la fecha original para no "perder" el día 31.
    for (let i = 0, d = e.date; d <= last; i++, d = addMonths(e.date, i * step)) if (d >= from) out.push(d)
  }
  return out
}

export function entriesBetween(data: Data, profile: Profile | null, from: string, to: string): Entry[] {
  const out: Entry[] = []
  const names = new Map(data.subjects.map((s) => [s.id, s.name]))
  const live = new Set(data.subjects.filter((s) => !s.archived).map((s) => s.id))

  const own = ownBirthday(profile?.prefs?.birth)
  for (const e of own ? [...data.events, own] : data.events)
    for (const date of occurrences(e, from, to))
      out.push({
        key: `e:${e.id}:${date}`, type: 'evento', id: e.id, date, start: e.start_time, end: e.end_time, title: e === own ? e.title : eventTitle(e), cake: e.kind === 'cumple',
        detail: e.location, area: e.area, subjectId: e.subject_id, done: false, remind: e.remind_minutes,
      })

  for (const c of data.class_slots) {
    if (!live.has(c.subject_id)) continue
    const a = profile?.semester_start && profile.semester_start > from ? profile.semester_start : from
    const b = profile?.semester_end && profile.semester_end < to ? profile.semester_end : to
    for (let d = addDays(a, (c.weekday - weekday(a) + 7) % 7); d <= b; d = addDays(d, 7))
      out.push({
        key: `c:${c.id}:${d}`, type: 'clase', id: c.subject_id, date: d, start: c.start_time, end: c.end_time,
        title: names.get(c.subject_id) ?? 'Clase', detail: c.room, area: 'universidad', subjectId: c.subject_id, done: false, remind: null,
      })
  }

  for (const t of data.tasks)
    if (t.due_date && t.due_date >= from && t.due_date <= to)
      out.push({
        key: `t:${t.id}`, type: 'tarea', id: t.id, date: t.due_date, start: t.due_time, end: null, title: t.title,
        detail: t.subject_id ? names.get(t.subject_id) ?? '' : '', area: t.area, subjectId: t.subject_id, done: t.done, remind: t.remind_minutes,
      })

  for (const p of data.projects) {
    const base = {
      type: 'proyecto' as const, id: p.id, start: null, end: null, area: 'universidad' as const, subjectId: p.subject_id,
      detail: names.get(p.subject_id) ?? '', done: p.status === 'entregado', remind: null,
    }
    if (p.due_date && p.due_date >= from && p.due_date <= to)
      out.push({ ...base, key: `p:${p.id}`, date: p.due_date, title: `Entrega: ${p.title}` })
    if (p.presentation_date && p.presentation_date >= from && p.presentation_date <= to)
      out.push({ ...base, key: `x:${p.id}`, date: p.presentation_date, title: `Exposición: ${p.title}` })
  }
  // Lo que no tiene hora va primero en su día.
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? '') || a.title.localeCompare(b.title))
}

export const byDate = (entries: Entry[]) => {
  const m = new Map<string, Entry[]>()
  for (const e of entries) { const l = m.get(e.date); if (l) l.push(e); else m.set(e.date, [e]) }
  return m
}

/** Reparte en columnas los bloques que se cruzan en la misma hora. */
export function columns<T extends { start: number; end: number }>(items: T[]): (T & { col: number; cols: number })[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end)
  const out: (T & { col: number; cols: number })[] = []
  let group: (T & { col: number; cols: number })[] = [], until = -1
  const close = () => { const n = Math.max(0, ...group.map((g) => g.col)) + 1; group.forEach((g) => (g.cols = n)); group = [] }
  for (const it of sorted) {
    if (it.start >= until) { close(); until = -1 }
    const busy = new Set(group.filter((g) => g.end > it.start).map((g) => g.col))
    let col = 0; while (busy.has(col)) col++
    const placed = { ...it, col, cols: 1 }
    group.push(placed); out.push(placed); until = Math.max(until, it.end)
  }
  close()
  return out
}

export interface Reminder { key: string; when: number; until: number; title: string; body: string }
/** Avisos de tareas, eventos y notas. Lo que no tiene hora avisa tomando como referencia las 9:00. */
export function reminders(data: Data, profile: Profile | null, date: string): Reminder[] {
  const out: Reminder[] = []
  for (const e of entriesBetween(data, profile, date, addDays(date, 8))) {
    if (e.remind == null || e.done) continue
    const start = at(e.date, e.start ?? '09:00').getTime()
    out.push({ key: `${e.key}:${e.start ?? ''}:${e.remind}`, when: start - e.remind * 6e4, until: start + 36e5, title: e.title, body: `${e.date === date ? 'Hoy' : e.date}${e.start ? ` a las ${e.start}` : ''}${e.detail ? ` · ${e.detail}` : ''}` })
  }
  for (const n of data.notes)
    if (n.remind_at) { const w = new Date(n.remind_at).getTime(); out.push({ key: `n:${n.id}:${n.remind_at}`, when: w, until: w + 864e5, title: n.title || 'Recordatorio', body: n.body.slice(0, 100) }) }
  return out
}
