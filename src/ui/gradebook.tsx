import { PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { add, removeWithUndo, update, useProfile, useTable } from '../lib/db'
import type { Subject } from '../lib/types'
import { gradeSummary } from '../lib/stats'
import { modeOf } from '../lib/grades'
import { dec, GRADE_KIND } from '../lib/labels'
import { Empty, Num, Seg, Select } from './kit'
import { CourseBook } from './coursebook'

/** Cinta de 0 a la nota máxima, con la meta marcada. */
export function GradeRibbon({ value, scale, mark, label }: { value: number | null; scale: number; mark: number; label: string }) {
  return <div className="grade-ribbon"><div className="ribbon" role="img" aria-label={`${label}: ${value == null ? 'sin notas' : dec(value)} de ${dec(scale)}. Meta ${dec(mark)}`}>{value != null && <i style={{ width: `${Math.min(100, (value / scale) * 100)}%` }} />}</div><span className="mark" style={{ left: `${Math.min(100, (mark / scale) * 100)}%` }}><small className="num">{dec(mark)}</small></span></div>
}
const MODES = [['cortes', 'Por cortes'], ['libre', 'Tabla libre']] as const
export function GradeBook({ subject: s }: { subject: Subject }) {
  const p = useProfile()!, items = useTable('grade_items').filter((i) => i.subject_id === s.id), mode = modeOf(s, items)
  return <section className="panel gradebook">
    <header><h2>{s.name}</h2><Seg label="Forma de calificar" value={mode} options={MODES} onChange={(m) => update('subjects', s.id, { grading: { ...s.grading, mode: m } })} /></header>
    {mode === 'cortes' ? <CourseBook subject={s} /> : <FreeBook subject={s} />}
    <label className="row small goal-in"><span className="muted">Mi meta en esta materia</span><Num className="input num" label="Meta" max={p.grade_scale} value={s.target_grade} placeholder={dec(p.pass_mark)} onChange={(target_grade) => update('subjects', s.id, { target_grade })} /></label>
  </section>
}
/** Tabla a medida, para materias que no se califican por cortes. */
function FreeBook({ subject: s }: { subject: Subject }) {
  const p = useProfile()!, items = useTable('grade_items').filter((i) => i.subject_id === s.id && !i.slot)
  const goal = s.target_grade ?? p.pass_mark, g = gradeSummary(items, p.grade_scale, goal)
  const what = s.target_grade != null ? 'tu meta' : 'aprobar'
  const say = g.average == null ? 'Registra tu primera nota y aquí verás cómo vas.'
    : g.outcome === 'lograda' ? `Ya aseguraste ${what} (${dec(goal)}). Lo que venga suma.`
    : g.outcome === 'posible' ? `Necesitas un promedio de ${dec(g.needed!)} en el ${dec(100 - g.graded)}% que falta para ${what === 'aprobar' ? 'aprobar' : 'llegar a tu meta'} (${dec(goal)}).`
    : g.outcome === 'imposible' ? `Para llegar a ${dec(goal)} harían falta ${dec(g.needed!)} sobre ${dec(p.grade_scale)} en lo que queda. Revisa tu meta o habla con tu docente.`
    : `La materia cerró con ${dec(g.accumulated)}, por debajo de ${dec(goal)}.`
  return <>
    <div className="grade-top"><p><b className="big num">{g.average == null ? '–' : dec(g.average)}</b><span className="muted">promedio actual</span></p>
      <div className="grow"><GradeRibbon value={g.average} scale={p.grade_scale} mark={goal} label={s.name} /><p>{say}</p></div></div>
    {items.length ? <div className="table" role="table" aria-label={`Notas de ${s.name}`}>
      <div className="tr th" role="row"><span role="columnheader">Actividad</span><span role="columnheader">Tipo</span><span role="columnheader">Peso %</span><span role="columnheader">Nota</span><span role="columnheader">Sobre</span><span /></div>
      {items.map((i) => <div className="tr" role="row" key={i.id}>
        <input className="input" aria-label="Actividad" maxLength={160} defaultValue={i.name} onChange={(e) => e.target.value.trim() && update('grade_items', i.id, { name: e.target.value })} />
        <Select label="Tipo" value={i.kind} options={GRADE_KIND} onChange={(kind) => update('grade_items', i.id, { kind })} />
        <label><small>Peso %</small><Num label="Peso en porcentaje" value={i.weight} onChange={(n) => (n ?? 0) <= 100 && update('grade_items', i.id, { weight: n ?? 0 })} /></label>
        <label><small>Nota</small><Num label="Nota" placeholder="–" value={i.score} onChange={(score) => update('grade_items', i.id, { score })} /></label>
        <label><small>Sobre</small><Num label="Nota máxima" value={i.max_score} onChange={(n) => n && update('grade_items', i.id, { max_score: n })} /></label>
        <button className="icon-btn" aria-label={`Eliminar ${i.name}`} onClick={() => removeWithUndo('grade_items', i, 'Nota eliminada')}><TrashIcon size={18} /></button></div>)}
      <p className={`small ${g.planned > 100 ? 'warn' : 'muted'}`}>{g.planned === 100 ? 'Los porcentajes suman 100%.' : g.planned > 100 ? `Los porcentajes suman ${dec(g.planned)}%. Ajusta los pesos para que no pasen de 100%.` : `Has repartido ${dec(g.planned)}% de 100%.`}</p>
    </div> : <Empty title="Arma tu tabla de notas">Añade trabajos, talleres, proyectos y exámenes con su peso. El promedio se calcula solo.</Empty>}
    <button className="btn" style={{ marginTop: 14 }} onClick={() => add('grade_items', { subject_id: s.id, name: 'Nueva nota', max_score: p.grade_scale })}><PlusIcon size={16} />Añadir nota</button>
  </>
}
