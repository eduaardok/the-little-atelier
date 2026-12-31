import { useState } from 'react'
import { HeartIcon, PlusIcon } from '@phosphor-icons/react'
import { add, removeWithUndo, update, useData } from '../lib/db'
import type { Plan } from '../lib/types'
import { daysBetween, fmtLong } from '../lib/dates'
import { specialDates } from '../lib/special'
import { savePrefs, usePrefs } from '../lib/prefs'
import { useToday } from '../lib/today'
import { Card, openBirthday, openEvent } from '../ui/forms'
import { Check, Empty, Field, Foot, Grow, LeafForm, PageHead, useDraft } from '../ui/kit'
import { closeLeaf, openLeaf } from '../ui/sheet'
import { inDays } from './hoy'

function PlanForm({ row }: { row: Plan }) {
  const { d, set, ok } = useDraft('plans', row, {}, (x) => !!x.title?.trim())
  return <LeafForm onEnter={closeLeaf}><div className="leaf-body">
    <Field label="Plan"><input className="input" maxLength={120} value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field>
    <Field label="Fecha (opcional)"><input type="date" className="input" value={d.date ?? ''} onChange={(e) => set({ date: e.target.value || null })} /></Field>
    <Field label="Nota"><Grow className="input" maxLength={500} placeholder="Hora, lugar, qué llevar…" value={d.note ?? ''} onChange={(e) => set({ note: e.target.value })} /></Field>
  </div><Foot isNew={false} ok={ok} create={() => {}} onDelete={() => { closeLeaf(); removeWithUndo('plans', { ...row, ...d } as Plan, 'Plan eliminado') }} /></LeafForm>
}
export default function Planes() {
  const now = useToday(), data = useData(), prefs = usePrefs(), hers = prefs.hers ?? [], [text, setText] = useState('')
  const dates = specialDates(data, prefs.birth, now), first = dates.find((s) => hers.includes(s.id))
  const plans = [...data.plans].sort((a, b) => Number(a.done) - Number(b.done) || (a.date ?? '9').localeCompare(b.date ?? '9') || a.created_at.localeCompare(b.created_at))
  const save = () => { const title = text.trim(); if (!title) return; add('plans', { title }); setText('') }
  return <div className="page">
    <PageHead title="Planes" sub="Lo que quieren hacer y las fechas que importan" />
    {first && <section className="panel t-count"><strong>{first.days === 0 ? 'Es hoy' : first.days === 1 ? '1 día' : `${first.days} días`}</strong><b>{first.title}</b><span className="muted small">{fmtLong(first.date)}</span></section>}
    <div className="t-cols"><Card title="Planes">
      <form className="t-add" onSubmit={(e) => { e.preventDefault(); save() }}><input className="input" aria-label="Nuevo plan" maxLength={120} placeholder="Un plan para los dos" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn main" disabled={!text.trim()}><PlusIcon size={18} />Añadir</button></form>
      {plans.length ? <ul className="t-list">{plans.map((p) => <li key={p.id}><Check on={p.done} label={p.title} onChange={(done) => update('plans', p.id, { done })} /><button className="grow" onClick={() => openLeaf('Plan', <PlanForm row={p} />)}><b data-done={p.done || undefined}>{p.title}</b><span className="muted small">{p.date ? fmtLong(p.date) : 'Sin fecha'}</span></button>{p.date && !p.done && <span className="t-num" data-late={p.date < now || undefined}>{inDays(daysBetween(now, p.date))}</span>}</li>)}</ul>
        : <Empty title="Sin planes todavía">Una cena, una caminata, algo que siempre dejan para después.</Empty>}
      <p className="muted small" style={{ marginTop: 12 }}>Por ahora solo los ves tú.</p>
    </Card>
    <Card title="Fechas" action={<button className="btn tight" onClick={openBirthday}><PlusIcon size={16} />Fecha</button>}>
      {dates.length ? <ul className="t-list">{dates.map((s) => <li key={s.key}><button className="grow" disabled={s.own} onClick={() => { const e = data.events.find((x) => x.id === s.id); if (e) openEvent(e) }}><b>{s.title}</b><span className="muted small">{fmtLong(s.date)}</span></button><span className="t-num">{inDays(s.days)}</span>
        {!s.own && <button className="icon-btn" aria-pressed={hers.includes(s.id)} aria-label={`${s.title}: es una fecha de los dos`} title="Es una fecha de los dos" onClick={() => savePrefs({ hers: hers.includes(s.id) ? hers.filter((x) => x !== s.id) : [...hers, s.id] })}><HeartIcon size={20} weight={hers.includes(s.id) ? 'fill' : 'regular'} /></button>}</li>)}</ul>
        : <Empty title="Sin fechas todavía">Añade su cumpleaños y el aniversario.</Empty>}
      {dates.some((s) => !s.own) && <p className="muted small" style={{ marginTop: 12 }}>Marca con el corazón las fechas de los dos. Cuando se acerquen, saldrán en tus ideas.</p>}
    </Card></div>
  </div>
}
