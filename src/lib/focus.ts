import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { add, getState, remove } from './db'
import { localDate } from './dates'
import { notify } from './reminders'

/** Un bloque de concentración o de descanso. Guarda la hora de fin, no una cuenta: así no se atrasa. */
export interface Run {
  id: string; kind: 'foco' | 'descanso'; status: 'corriendo' | 'pausa' | 'fin'
  total: number; left: number; endsAt: number
  rest: number; subject_id: string | null; task_id: string | null; title: string; sound: boolean
}
const MIN = 60_000
export const leftOf = (r: Run, now: number) => (r.status === 'corriendo' ? Math.max(0, r.endsAt - now) : r.left)
export const elapsedMinutes = (r: Run, now: number) => Math.floor((r.total - leftOf(r, now)) / MIN)
export const clock = (ms: number) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), p = (n: number) => String(n).padStart(2, '0'); return `${h ? `${h}:` : ''}${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}` }

const KEY = 'atelier:foco'
const read = (): Run | null => { try { const r = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return r && typeof r.endsAt === 'number' && typeof r.total === 'number' ? r : null } catch { return null } }
let run: Run | null = typeof window === 'undefined' ? null : read()
const ls = new Set<() => void>()
const put = (r: Run | null) => { run = r; try { r ? localStorage.setItem(KEY, JSON.stringify(r)) : localStorage.removeItem(KEY) } catch { /* bloqueado */ } ls.forEach((f) => f()) }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { run = read(); ls.forEach((f) => f()) } })
/** Si la ventanita está a la vista en este dispositivo. */
const MINI = 'atelier:foco-mini'
let mini = (() => { try { return localStorage.getItem(MINI) === '1' } catch { return false } })()
export const setMini = (on: boolean) => { mini = on; try { on ? localStorage.setItem(MINI, '1') : localStorage.removeItem(MINI) } catch { /* bloqueado */ } ls.forEach((f) => f()) }
export const useMini = () => useSyncExternalStore((l) => { ls.add(l); return () => ls.delete(l) }, () => mini)
export const useRun = () => useSyncExternalStore((l) => { ls.add(l); return () => ls.delete(l) }, () => run)

// ───── Sonido: tres notas suaves, sin archivos ─────
let audio: AudioContext | null = null
const wakeAudio = () => { try { audio ??= new AudioContext(); void audio.resume() } catch { /* sin sonido */ } }
function chime() {
  if (!audio) return
  try { [523.25, 659.25, 783.99].forEach((f, i) => {
    const o = audio!.createOscillator(), g = audio!.createGain(), t = audio!.currentTime + i * 0.24
    o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
    o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + 1.4)
  }) } catch { /* sin sonido */ }
}

// ───── Acciones ─────
export function begin(o: { minutes: number; rest: number; subject_id: string | null; task_id: string | null; title: string; sound: boolean }) {
  wakeAudio()
  const total = o.minutes * MIN
  put({ id: crypto.randomUUID(), kind: 'foco', status: 'corriendo', total, left: total, endsAt: Date.now() + total, rest: o.rest, subject_id: o.subject_id, task_id: o.task_id, title: o.title, sound: o.sound })
}
export function takeBreak() { if (!run) return; wakeAudio(); const total = run.rest * MIN; put({ ...run, id: crypto.randomUUID(), kind: 'descanso', status: 'corriendo', total, left: total, endsAt: Date.now() + total }) }
export function pause() { if (run?.status === 'corriendo') put({ ...run, left: leftOf(run, Date.now()), status: 'pausa' }) }
export function resume() { if (run?.status !== 'pausa') return; wakeAudio(); put({ ...run, status: 'corriendo', endsAt: Date.now() + run.left }) }
export const clearRun = () => put(null)

/** Suma el tiempo al registro de estudio. Con el id del bloque, dos pestañas abiertas no lo duplican. */
function record(r: Run, minutes: number, when: number) {
  if (r.kind !== 'foco' || minutes < 1) return false
  const { subjects, activities } = getState().data
  if (!activities.some((a) => a.id === r.id)) add('activities', { id: r.id, kind: 'estudio', title: r.title || 'Concentración', date: localDate(new Date(when).toISOString()), minutes, subject_id: subjects.some((s) => s.id === r.subject_id) ? r.subject_id : null })
  return true
}
/** Termina antes de tiempo y guarda los minutos que sí se hicieron. */
export function finishEarly() {
  if (!run) return
  const r = run, n = elapsedMinutes(r, Date.now())
  put(null)
  if (record(r, n, Date.now())) toast(`Se guardaron ${n} min de estudio`, { action: { label: 'No guardar', onClick: () => remove('activities', r.id) } })
}
/** Revisa si el bloque ya terminó, esté donde esté dentro de la app. */
export function useFocusWatch(ready: boolean) {
  const r = useRun()
  useEffect(() => {
    if (!ready || r?.status !== 'corriendo') return
    const check = () => {
      if (run?.status !== 'corriendo' || Date.now() < run.endsAt) return
      const end = run, late = Date.now() - end.endsAt > 5 * MIN
      put({ ...end, status: 'fin', left: 0 })
      record(end, Math.round(end.total / MIN), end.endsAt)
      if (end.sound && !late) chime()
      if (end.kind === 'foco') void notify('Terminaste tu bloque', `${Math.round(end.total / MIN)} min sumados a tu registro de estudio.`)
      else if (!late) void notify('Se acabó el descanso', 'Cuando quieras, empieza otro bloque.')
    }
    check()
    const t = setInterval(check, 500)
    document.addEventListener('visibilitychange', check)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check) }
  }, [ready, r])
}
/** Hora que avanza sola, para dibujar el reloj. */
export function useNow(on: boolean, ms = 250) {
  const [n, set] = useState(Date.now())
  useEffect(() => { if (!on) return; set(Date.now()); const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t) }, [on, ms])
  return n
}
