import { useState } from 'react'
import { LockSimpleIcon, PlusIcon } from '@phosphor-icons/react'
import { add, removeWithUndo, useTable } from '../lib/db'
import type { Detail, DetailKind } from '../lib/types'
import { label } from '../lib/labels'
import { Empty, Field, Foot, Grow, LeafForm, PageHead, Select, useDraft } from '../ui/kit'
import { closeLeaf, openLeaf } from '../ui/sheet'

const KINDS = [['gusto', 'Gustos'], ['regalo', 'Regalos'], ['talla', 'Tallas'], ['lugar', 'Lugares'], ['otro', 'Otros']] as const
const HINT: Record<DetailKind | '', string> = { '': 'Algo que mencionó', gusto: 'Ej. Chocolate con almendras', regalo: 'Algo que le gustaría recibir', talla: 'Ej. Anillo 6, zapatos 37', lugar: 'Un sitio al que quiere ir', otro: 'Algo que conviene recordar' }

function DetailForm({ row }: { row: Detail }) {
  const { d, set, ok } = useDraft('details', row, {}, (x) => !!x.title?.trim())
  return <LeafForm onEnter={closeLeaf}><div className="leaf-body">
    <Field label="Detalle"><input className="input" maxLength={120} value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
    <Field label="Dónde va"><Select value={d.kind!} options={KINDS} onChange={(kind) => set({ kind })} /></Field>
    <Field label="Nota"><Grow className="input" maxLength={500} placeholder="Cuándo lo dijo, dónde se compra…" value={d.note ?? ''} onChange={(e) => set({ note: e.target.value })} /></Field>
    {(d.kind === 'regalo' || d.kind === 'lugar') && <label className="t-switch"><span>{d.kind === 'regalo' ? 'Ya se lo regalé' : 'Ya fuimos'}</span><input type="checkbox" role="switch" checked={!!d.done} onChange={(e) => set({ done: e.target.checked })} /></label>}
  </div><Foot isNew={false} ok={ok} create={() => {}} onDelete={() => { closeLeaf(); removeWithUndo('details', { ...row, ...d } as Detail, 'Detalle eliminado') }} /></LeafForm>
}
export default function Detalles() {
  const all = useTable('details'), [kind, setKind] = useState<'' | DetailKind>(''), [text, setText] = useState('')
  const list = all.filter((d) => !kind || d.kind === kind).sort((a, b) => Number(a.done) - Number(b.done) || b.created_at.localeCompare(a.created_at))
  const save = () => { const title = text.trim(); if (!title) return; add('details', { title, kind: kind || 'gusto' }); setText('') }
  return <div className="page">
    <PageHead title="Detalles de ella" sub="Lo que le gusta y conviene recordar" />
    <p className="row muted small"><LockSimpleIcon size={18} />Solo tú ves esta lista.</p>
    <div className="t-chips" role="group" aria-label="Tipo de detalle">{([['', 'Todo'], ...KINDS] as const).map(([k, t]) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{t}</button>)}</div>
    <form className="t-add" onSubmit={(e) => { e.preventDefault(); save() }}><input className="input" aria-label="Nuevo detalle" maxLength={120} placeholder={HINT[kind]} value={text} onChange={(e) => setText(e.target.value)} /><button className="btn main" disabled={!text.trim()}><PlusIcon size={18} />Añadir</button></form>
    <section className="panel">{list.length ? <ul className="t-list">{list.map((d) => <li key={d.id}><button className="grow" onClick={() => openLeaf('Detalle', <DetailForm row={d} />)}><b data-done={d.done || undefined}>{d.title}</b>{d.note && <span className="muted small two-lines">{d.note}</span>}</button>{!kind && <span className="t-tag">{label(KINDS, d.kind)}</span>}</li>)}</ul>
      : <Empty title={all.length ? 'Nada en esta parte' : 'Empieza con uno'}>{all.length ? 'Escribe arriba y quedará guardado aquí.' : 'Un sabor, una talla, un sitio que mencionó. Con eso salen las ideas de cada día.'}</Empty>}</section>
  </div>
}
