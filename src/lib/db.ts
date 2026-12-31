import { useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { supabase } from './supabase'
import type { Data, Profile, TableName, Tables } from './types'
import { CASCADE, DEFAULTS, TABLES, emptyData } from './defaults'

/**
 * Almacén de la app. Todo cambio se ve al instante y entra en una cola que se guarda
 * sola en la base de datos. Si no hay internet, la cola queda en el dispositivo y se
 * envía cuando vuelve la conexión.
 */
type Row = Record<string, unknown> & { id: string }
interface Op { table: TableName | 'profiles'; kind: 'upsert' | 'update' | 'delete'; id: string; data?: Record<string, unknown> }
export type Sync = 'guardado' | 'guardando' | 'sin-conexion'
interface State { phase: 'cargando' | 'listo' | 'error'; sync: Sync; data: Data; profile: Profile | null }

let state: State = { phase: 'cargando', sync: 'guardado', data: emptyData(), profile: null }
let uid = ''
let queue: Op[] = []
let running: Promise<boolean> | null = null
let timer = 0
const listeners = new Set<() => void>()

const set = (p: Partial<State>) => { state = { ...state, ...p }; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }
export const getState = () => state
export const useAtelier = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribe, () => pick(state))
export const useTable = <K extends TableName>(t: K): Tables[K][] => useAtelier((s) => s.data[t]) as Tables[K][]
export const useData = () => useAtelier((s) => s.data)
export const useProfile = () => useAtelier((s) => s.profile)

const queueKey = () => `atelier:cola:${uid}`
const persist = () => { try { queue.length ? localStorage.setItem(queueKey(), JSON.stringify(queue)) : localStorage.removeItem(queueKey()) } catch { /* almacenamiento lleno o bloqueado */ } }

// ───── Aplicar cambios en memoria ─────
function applyTo(data: Data, op: Op): Data {
  if (op.table === 'profiles') return data
  const rows = data[op.table] as unknown as Row[]
  const next = { ...data } as unknown as Record<string, Row[]>
  if (op.kind === 'delete') {
    next[op.table] = rows.filter((r) => r.id !== op.id)
    for (const c of CASCADE[op.table] ?? []) {
      const kids = next[c.table]
      const hit = kids.filter((r) => r[c.key] === op.id)
      if (!hit.length) continue
      if (c.mode === 'null') next[c.table] = kids.map((r) => (r[c.key] === op.id ? { ...r, [c.key]: null } : r))
      else for (const k of hit) Object.assign(next, applyTo(next as unknown as Data, { table: c.table, kind: 'delete', id: k.id }))
    }
  } else if (rows.some((r) => r.id === op.id)) next[op.table] = rows.map((r) => (r.id === op.id ? { ...r, ...op.data } : r))
  else if (op.kind === 'upsert') next[op.table] = [...rows, op.data as Row]
  return next as unknown as Data
}

function push(op: Op) {
  set({ data: applyTo(state.data, op), sync: state.sync === 'sin-conexion' ? 'sin-conexion' : 'guardando' })
  // Escribir una nota genera muchos cambios seguidos: se funden en uno solo.
  // Solo con el último de la cola (para no adelantar cambios a filas de las que dependen)
  // y nunca con el que ya se está enviando.
  const i = queue.length - 1
  const prev = queue[i]
  if (op.kind === 'update' && prev?.table === op.table && prev.id === op.id && prev.kind !== 'delete' && !(running && i === 0)) prev.data = { ...prev.data, ...op.data }
  else queue.push(op)
  persist()
  schedule(450)
}
const schedule = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => void flush(), ms) }

async function send(op: Op) {
  const t = supabase.from(op.table)
  if (op.kind === 'upsert') return t.upsert(op.data!)
  if (op.kind === 'update') return t.update(op.data!).eq('id', op.id)
  return t.delete().eq('id', op.id)
}

/** Envía la cola. Devuelve true si todo quedó guardado. */
export function flush(): Promise<boolean> {
  return (running ??= (async () => {
    clearTimeout(timer)
    const owner = uid
    while (queue.length && uid === owner) {
      set({ sync: 'guardando' })
      const op = queue[0]
      let res: { error: { message: string; code?: string } | null; status: number }
      try { res = await send(op) } catch { res = { error: { message: 'red' }, status: 0 } }
      if (uid !== owner) return false
      if (res.error) {
        const temporary = !res.status || res.status >= 500 || [401, 408, 429].includes(res.status)
        if (temporary) { set({ sync: 'sin-conexion' }); schedule(8000); return false }
        queue.shift(); persist()
        console.error('No se guardó', op.table, res.error)
        // Repetido: ya estaba guardado desde otro dispositivo. No hay nada que avisar.
        if (res.error.code !== '23505') toast.error('Un cambio no se pudo guardar', { description: 'Recuperé la última versión guardada. Revisa el dato e inténtalo de nuevo.' })
        await refresh().catch(() => {})
        continue
      }
      queue.shift(); persist(); sent++
    }
    set({ sync: 'guardado' })
    return true
  })().finally(() => { running = null; if (queue.length && state.sync !== 'sin-conexion') schedule(0) }))
}

// ───── Leer ─────
const clean = (r: Row): Row => {
  // La base devuelve '08:00:00'; los campos de hora usan '08:00'.
  for (const k of ['start_time', 'end_time', 'due_time']) if (typeof r[k] === 'string') r[k] = (r[k] as string).slice(0, 5)
  delete r.user_id
  return r
}
async function readAll(t: TableName): Promise<Row[]> {
  const out: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(t).select('*').order('created_at').order('id').range(from, from + 999)
    if (error) throw error
    out.push(...(data as Row[]).map(clean))
    if (data.length < 1000) return out
  }
}
let refreshing = 0, sent = 0
export async function refresh(): Promise<void> {
  const owner = uid, turn = ++refreshing, before = sent
  const [profile, ...tables] = await Promise.all([supabase.from('profiles').select('*').eq('id', owner).maybeSingle(), ...TABLES.map(readAll)])
  if (profile.error) throw profile.error
  if (uid !== owner || turn !== refreshing) return
  // Algo se guardó mientras se leía: lo leído puede ser anterior a ese cambio y lo haría desaparecer. Se lee otra vez.
  if (before !== sent) return refresh()
  let data = { ...emptyData(), ...Object.fromEntries(TABLES.map((t, i) => [t, tables[i]])) } as Data
  let prof = profile.data as Profile
  for (const op of queue) { if (op.table === 'profiles') prof = { ...prof, ...op.data }; else data = applyTo(data, op) }
  set({ data, profile: prof, phase: 'listo' })
}

export async function start(userId: string) {
  if (uid === userId) return
  uid = userId
  try { queue = JSON.parse(localStorage.getItem(queueKey()) ?? '[]') } catch { queue = [] }
  set({ phase: 'cargando', data: emptyData(), profile: null, sync: 'guardado' })
  await load()
}
export async function load() {
  set({ phase: 'cargando' })
  try { await refresh(); if (queue.length) void flush() } catch (e) { console.error(e); set({ phase: 'error' }) }
}
export function stop() {
  uid = ''; queue = []; clearTimeout(timer)
  set({ phase: 'cargando', data: emptyData(), profile: null, sync: 'guardado' })
}
export const pending = () => queue.length

let seen = Date.now()
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void flush())
  document.addEventListener('visibilitychange', () => {
    if (!uid) return
    if (document.visibilityState === 'hidden') { seen = Date.now(); void flush() }
    // Al volver tras un rato, trae lo que se haya cambiado en otro dispositivo.
    else if (Date.now() - seen > 60_000 && state.phase === 'listo') void flush().then((ok) => (ok ? refresh() : undefined)).catch(() => {})
  })
}

// ───── Escribir ─────
type New<K extends TableName> = Partial<Tables[K]>
export function add<K extends TableName>(table: K, row: New<K>): Tables[K] {
  const now = new Date().toISOString()
  const full = { ...structuredClone(DEFAULTS[table]), created_at: now, ...(table === 'notes' ? { updated_at: now } : {}), ...row, id: row.id ?? crypto.randomUUID() } as unknown as Tables[K]
  push({ table, kind: 'upsert', id: full.id, data: full as unknown as Record<string, unknown> })
  return full
}
export function update<K extends TableName>(table: K, id: string, patch: Partial<Tables[K]>) {
  push({ table, kind: 'update', id, data: (table === 'notes' ? { updated_at: new Date().toISOString(), ...patch } : patch) as Record<string, unknown> })
}
export const remove = (table: TableName, id: string) => push({ table, kind: 'delete', id })
/** Borra y ofrece deshacer. Solo para filas sin nada colgando de ellas. */
export function removeWithUndo<K extends TableName>(table: K, row: Tables[K], message: string) {
  remove(table, row.id)
  toast(message, { action: { label: 'Deshacer', onClick: () => void add(table, row) } })
}
export function saveProfile(patch: Partial<Profile>) {
  if (!state.profile) return
  set({ profile: { ...state.profile, ...patch } })
  push({ table: 'profiles', kind: 'update', id: state.profile.id, data: patch })
}
