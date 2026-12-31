import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Sprig } from './art'
import { add, update, useTable } from '../lib/db'
import type { TableName, Tables } from '../lib/types'
import { closeLeaf, lockLeaf } from './sheet'
import { APP, STUDY } from '../lib/app'

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => (
  <label className="field"><span>{label}</span>{children}{hint && <small className="muted small">{hint}</small>}</label>
)
export function Seg<T extends string>({ value, options, onChange, label, full }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string; full?: boolean }) {
  return <div className={`seg ${full ? 'full' : ''}`} role="group" aria-label={label}>{options.map(([k, t]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => onChange(k)}>{t}</button>)}</div>
}
export function Select<T extends string>({ value, options, onChange, label, className = '' }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label?: string; className?: string }) {
  return <select className={`input ${className}`} aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
}
export const Check = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="checkbox" aria-checked={on} aria-label={label} className="check" onClick={(e) => { e.stopPropagation(); onChange(!on) }}>
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff6f2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2.5 7.5 3 3 6-7" /></svg>
  </button>
)
export const Ribbon = ({ value, label, over }: { value: number; label: string; over?: boolean }) => {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return <div className={`ribbon ${over ? 'over' : ''}`} role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>{v > 0 && <i style={{ width: `${Math.max(v, 4)}%` }} />}</div>
}
export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="empty">{!STUDY && <Sprig />}<strong>{title}</strong>{children && <p>{children}</p>}{action}</div>
)
export const PageHead = ({ title, sub, children }: { title: string; sub: ReactNode; children?: ReactNode }) => {
  useEffect(() => { document.title = `${title} · ${APP.name}` }, [title])
  return <header className="page-head"><div className="grow"><h1>{title}</h1><p className="muted">{sub}</p></div>{children && <div className="row wrap page-actions">{children}</div>}</header>
}
export function SubjectTag({ id }: { id: string | null }) {
  const s = useTable('subjects').find((x) => x.id === id)
  return s ? <span className="tag" data-c={s.color}><i className="dot" /><span className="clip">{s.name}</span></span> : null
}
export function SubjectSelect({ value, onChange, empty = 'Ninguna' }: { value: string | null; onChange: (v: string | null) => void; empty?: string }) {
  const all = useTable('subjects').filter((s) => !s.archived || s.id === value)
  return <Select value={value ?? ''} onChange={(v) => onChange(v || null)} options={[['', empty], ...all.map((s) => [s.id, s.name] as const)]} />
}
/** Área de texto que crece con lo que se escribe. */
export function Grow(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const fit = () => { const e = ref.current; if (e) { e.style.height = 'auto'; e.style.height = `${e.scrollHeight + 2}px` } }
  useLayoutEffect(fit, [p.value])
  // También al girar el celular o cuando termina de cargar la letra.
  useEffect(() => { let w = 0; const o = new ResizeObserver(([e]) => { if (e.contentRect.width !== w) { w = e.contentRect.width; fit() } }); o.observe(ref.current!); document.fonts.addEventListener('loadingdone', fit); return () => { o.disconnect(); document.fonts.removeEventListener('loadingdone', fit) } }, [])
  return <textarea ref={ref} rows={1} {...p} style={{ ...p.style, resize: 'none', overflow: 'hidden' }} />
}
/** Campo numérico que acepta coma o punto y no estorba mientras se escribe. */
export function Num({ value, onChange, label, placeholder, className = 'input num', auto, max }: { value: number | null | undefined; onChange: (n: number | null) => void; label?: string; placeholder?: string; className?: string; auto?: boolean; max?: number }) {
  const show = (v: number | null | undefined) => (v == null ? '' : String(v).replace('.', ','))
  const read = (t: string) => { const x = t.trim().replace(',', '.'); return x === '' || !/^\d*\.?\d*$/.test(x) || x === '.' ? null : Math.round(Number(x) * 100) / 100 }
  const [text, setText] = useState(show(value))
  useEffect(() => { if (read(text) !== (value ?? null)) setText(show(value)) }, [value]) // eslint-disable-line
  return <input className={className} inputMode="decimal" aria-label={label} placeholder={placeholder} data-autofocus={auto || undefined} value={text}
    onChange={(e) => { const t = e.target.value; if (!/^\d*[.,]?\d{0,2}$/.test(t) || (max != null && (read(t) ?? 0) > max)) return; setText(t); onChange(read(t)) }} />
}

/**
 * Borrador de un formulario. Si la fila ya existe, cada cambio válido se guarda solo;
 * si es nueva, espera al botón de crear.
 */
export function useDraft<K extends TableName>(table: K, row: Tables[K] | null, init: Partial<Tables[K]>, valid: (d: Partial<Tables[K]>) => boolean) {
  const [d, setD] = useState<Partial<Tables[K]>>(row ?? init)
  const unsaved = useRef<Partial<Tables[K]>>({})
  const ok = valid(d)
  const set = (patch: Partial<Tables[K]>) => {
    const n = { ...d, ...patch }
    setD(n)
    if (!row) return lockLeaf(true)
    Object.assign(unsaved.current, patch)
    if (valid(n)) { update(table, row.id, unsaved.current); unsaved.current = {} }
  }
  const create = () => { if (!valid(d)) return null; const r = add(table, d); closeLeaf(); return r }
  return { d, set, ok, isNew: !row, create }
}
export function Foot({ isNew, ok, create, onDelete, label = 'Crear' }: { isNew: boolean; ok: boolean; create: () => void; onDelete?: () => void; label?: string }) {
  return <div className="leaf-foot">
    {isNew ? <button type="button" className="btn quiet" onClick={closeLeaf}>Cancelar</button> : onDelete ? <button type="button" className="btn danger" onClick={onDelete}>Eliminar</button> : <span />}
    {isNew ? <button type="submit" className="btn main" disabled={!ok} onClick={(e) => { e.preventDefault(); create() }}>{label}</button>
      : <button type="button" className="btn main" disabled={!ok} onClick={closeLeaf}>Listo</button>}
  </div>
}
/** Envoltura de formulario: Enter en un campo de una línea crea o cierra. */
export const LeafForm = ({ onEnter, children }: { onEnter: () => void; children: ReactNode }) => (
  <form style={{ display: 'contents' }} onSubmit={(e) => { e.preventDefault(); onEnter() }}>{children}</form>
)
