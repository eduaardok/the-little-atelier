import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { HourglassMediumIcon, ListPlusIcon, PlusIcon, TrashIcon } from '@phosphor-icons/react'
import { add, getState, removeWithUndo, update, useProfile, useTable } from '../lib/db'
import type { GradeGroup, GradeItem, Grading, Slot, Subject } from '../lib/types'
import { accMax, advice, courseOf, EXAM, examNeeded, finalWith, forecast, groupsOf, partOf, PARTS, termNeed, TERMS, termsNeeded, type Term } from '../lib/grades'
import { countdown, today } from '../lib/dates'
import { dec } from '../lib/labels'
import { Empty, Num, Select } from './kit'
import { openTask } from './forms'
import { closeLeaf, openLeaf } from './sheet'
import { GradeRibbon } from './gradebook'

const two = (n: number) => Math.round(n * 100) / 100

/** Nombres frecuentes, para no empezar de cero. Todos se pueden cambiar. */
const USUAL: Record<string, string[]> = { a: ['Tareas', 'Proyectos'], p: ['Exposiciones', 'Práctica experimental'], e: ['Lecciones frecuentes', 'Lección parcial'] }
const newGroup = (name: string, weight: number): GradeGroup => ({ id: crypto.randomUUID().slice(0, 8), name, weight })
const MAX_GROUPS = 6

const RowHead = () => <div className="tr th" role="row"><span role="columnheader">Actividad</span><span role="columnheader">Nota</span><span role="columnheader">Sobre</span><span role="columnheader">Grupo</span><span /></div>
function ItemRow({ item: i, groups }: { item: GradeItem; groups: GradeGroup[] }) {
  const lost = !groups.some((x) => x.id === i.group_id)
  return <div className="tr" role="row">
    <input className="input" aria-label="Actividad" maxLength={160} defaultValue={i.name} onChange={(e) => e.target.value.trim() && update('grade_items', i.id, { name: e.target.value })} />
    <label><small>Nota</small><Num label={`Nota de ${i.name}`} placeholder="–" max={i.max_score} value={i.score} onChange={(score) => update('grade_items', i.id, { score })} /></label>
    <label><small>Sobre</small><Num label="Nota máxima" value={i.max_score} onChange={(n) => n && update('grade_items', i.id, { max_score: n })} /></label>
    <label><small>Grupo</small><Select label={`Grupo de ${i.name}`} value={lost ? '' : i.group_id!} options={[...(lost ? [['', 'Elegir'] as const] : []), ...groups.map((x) => [x.id, x.name] as const)]} onChange={(group_id) => group_id && update('grade_items', i.id, { group_id })} /></label>
    <button className="icon-btn" aria-label={`Eliminar ${i.name}`} onClick={() => removeWithUndo('grade_items', i, 'Actividad eliminada')}><TrashIcon size={18} /></button></div>
}
/** Las ponderaciones de una parte: grupos con su peso, y dentro de cada uno sus notas. */
function Groups({ subject, items, groups, scale, onChange, slot }: { subject: string; slot: Slot; items: GradeItem[]; groups: GradeGroup[]; scale: number; onChange: (g: GradeGroup[]) => void }) {
  const sum = two(groups.reduce((a, x) => a + x.weight, 0)), lost = items.filter((i) => !groups.some((x) => x.id === i.group_id))
  const set = (id: string, patch: Partial<GradeGroup>) => onChange(groups.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  // Con dos grupos, lo que no es de uno es del otro.
  const weigh = (id: string, n: number) => onChange(groups.map((x) => (x.id === id ? { ...x, weight: n } : groups.length === 2 ? { ...x, weight: two(100 - n) } : x)))
  const drop = (x: GradeGroup) => {
    const before = groups
    onChange(groups.filter((y) => y.id !== x.id))
    toast('Grupo eliminado. Sus notas siguen guardadas.', { action: { label: 'Deshacer', onClick: () => onChange(before) } })
  }
  return <>
    {groupsOf(groups, items, scale).map((x) => <section key={x.id} className="w-group" aria-label={x.name}>
      <header><input className="input" aria-label="Nombre del grupo" maxLength={40} defaultValue={x.name} onChange={(e) => e.target.value.trim() && set(x.id, { name: e.target.value })} />
        <label className="pct"><Num label={`Peso de ${x.name}`} max={100} value={x.weight} onChange={(n) => weigh(x.id, n ?? 0)} /><span aria-hidden>%</span></label>
        <button className="icon-btn" aria-label={`Eliminar el grupo ${x.name}`} onClick={() => drop(x)}><TrashIcon size={18} /></button></header>
      {x.items.length > 0 && <div className="table acts grouped" role="table" aria-label={`Notas de ${x.name}`}><RowHead />{x.items.map((i) => <ItemRow key={i.id} item={i} groups={groups} />)}</div>}
      <footer><button className="btn tight" onClick={() => add('grade_items', { subject_id: subject, slot, group_id: x.id, name: `${x.name} ${x.items.length + 1}`.slice(0, 160), max_score: scale })}><PlusIcon size={15} />Añadir nota</button>
        <span className="small muted">{x.share === 0 ? 'Sin peso, no cuenta' : x.value == null ? 'Aún sin notas' : <>Promedio <b className="num">{dec(two(x.value))}</b></>}</span></footer>
    </section>)}
    {lost.length > 0 && <section className="w-group" aria-label="Sin grupo"><p className="small notice">Elige un grupo para {lost.length === 1 ? 'esta nota' : 'estas notas'}. Mientras tanto no {lost.length === 1 ? 'cuenta' : 'cuentan'}.</p>
      <div className="table acts grouped" role="table" aria-label="Notas sin grupo"><RowHead />{lost.map((i) => <ItemRow key={i.id} item={i} groups={groups} />)}</div></section>}
    <div className="w-foot"><button className="btn" disabled={groups.length >= MAX_GROUPS} onClick={() => onChange([...groups, newGroup(`Grupo ${groups.length + 1}`, Math.max(0, two(100 - sum)))])}><PlusIcon size={16} />Añadir grupo</button>
      <p className={`small ${sum > 100 ? 'warn' : 'muted'}`} role="status">{sum === 0 ? 'Sin pesos, todos los grupos valen lo mismo.' : sum > 100 ? `Los grupos suman ${dec(sum)}%. Ajústalos para que no pasen de 100%.` : sum < 100 ? `Los grupos suman ${dec(sum)}%. Falta repartir ${dec(two(100 - sum))}%.` : 'Los grupos suman 100%.'}</p></div>
  </>
}

/** Las actividades de una parte del corte, con los pesos que puso el docente. */
function Activities({ subject, slot }: { subject: string; slot: Slot }) {
  const scale = useProfile()?.grade_scale ?? 10
  const items = useTable('grade_items').filter((i) => i.subject_id === subject && i.slot === slot)
  const g = useTable('subjects').find((s) => s.id === subject)?.grading ?? {}
  const groups = g.groups?.[slot] ?? [], twin = `${slot[1] === '1' ? 'c2' : 'c1'}${slot[2]}` as Slot, other = g.groups?.[twin] ?? []
  const setGroups = (list: GradeGroup[]) => { const now = getState().data.subjects.find((s) => s.id === subject)?.grading ?? {}, all = { ...now.groups }; if (list.length) all[slot] = list; else delete all[slot]; update('subjects', subject, { grading: { ...now, groups: all } }) }
  // Al empezar, las notas que ya había pasan al primer grupo para que sigan contando.
  const start = (list: GradeGroup[]) => { setGroups(list); items.forEach((i) => update('grade_items', i.id, { group_id: list[0].id })) }
  const p = partOf(slot, { groups: g.groups }, items, scale), sum = two(items.reduce((a, i) => a + i.weight, 0))
  return <>
    <div className="leaf-body">
      {groups.length ? <Groups {...{ subject, slot, items, groups, scale }} onChange={setGroups} /> : <>
      {items.length ? <div className="table acts" role="table" aria-label="Actividades">
        <div className="tr th" role="row"><span role="columnheader">Actividad</span><span role="columnheader">Peso %</span><span role="columnheader">Nota</span><span role="columnheader">Sobre</span><span /></div>
        {items.map((i) => <div className="tr" role="row" key={i.id}>
          <input className="input" aria-label="Actividad" maxLength={160} defaultValue={i.name} onChange={(e) => e.target.value.trim() && update('grade_items', i.id, { name: e.target.value })} />
          <label><small>Peso %</small><Num label="Peso en porcentaje" placeholder="–" max={100} value={i.weight || null} onChange={(n) => update('grade_items', i.id, { weight: n ?? 0 })} /></label>
          <label><small>Nota</small><Num label="Nota" placeholder="–" max={i.max_score} value={i.score} onChange={(score) => update('grade_items', i.id, { score })} /></label>
          <label><small>Sobre</small><Num label="Nota máxima" value={i.max_score} onChange={(n) => n && update('grade_items', i.id, { max_score: n })} /></label>
          <button className="icon-btn" aria-label={`Eliminar ${i.name}`} onClick={() => removeWithUndo('grade_items', i, 'Actividad eliminada')}><TrashIcon size={18} /></button></div>)}
        <p className={`small ${sum > 100 ? 'warn' : 'muted'}`}>{sum === 0 ? 'Sin pesos, todas valen lo mismo.' : sum > 100 ? `Los pesos suman ${dec(sum)}%. Ajústalos para que no pasen de 100%.` : sum < 100 ? `Los pesos suman ${dec(sum)}%. El resto cuenta como pendiente.` : 'Los pesos suman 100%.'}</p>
      </div> : <Empty title="Aún sin actividades">Añade talleres, informes o lecciones con su nota. El peso es opcional.</Empty>}
      <button className="btn" style={{ justifySelf: 'start' }} onClick={() => add('grade_items', { subject_id: subject, slot, name: `Actividad ${items.length + 1}`, max_score: scale })}><PlusIcon size={16} />Añadir actividad</button>
      <section className="w-start"><h3>Ponderaciones</h3><p className="small muted">Si tu docente reparte esta parte en grupos, como {USUAL[slot[2]][0].toLowerCase()} y {USUAL[slot[2]][1].toLowerCase()}, ponle a cada uno su porcentaje.{items.length > 0 && ' Tus notas pasarán al primer grupo y luego podrás moverlas.'}</p>
        <div className="row wrap"><button className="btn" onClick={() => start(USUAL[slot[2]].map((n) => newGroup(n, 50)))}>Usar grupos</button>
          {other.length > 0 && <button className="btn" onClick={() => start(other.map((x) => newGroup(x.name, x.weight)))}>Copiar los del {slot[1] === '1' ? 'segundo' : 'primer'} corte</button>}</div></section></>}
      {g.scores?.[slot] != null && items.length > 0 && <p className="small notice">Ahora cuenta la nota que escribiste a mano ({dec(g.scores[slot]!)}). Bórrala para usar la de estas actividades.</p>}
    </div>
    <div className="leaf-foot"><span className="muted small">{p.value == null ? 'Se guarda solo' : `Promedio: ${dec(two(p.value))}${p.done < 1 ? `, con ${Math.round(p.done * 100)}% calificado` : ''}`}</span><button className="btn main" onClick={closeLeaf}>Listo</button></div>
  </>
}

/** La materia por cortes: cuánto lleva, cuánto necesita en el examen y qué pasaría si… */
export function CourseBook({ subject: s }: { subject: Subject }) {
  const p = useProfile()!, scale = p.grade_scale, go = useNavigate()
  const items = useTable('grade_items').filter((i) => i.subject_id === s.id), tasks = useTable('tasks')
  const g: Grading = s.grading ?? {}, goal = s.target_grade ?? p.pass_mark, c = courseOf(g, items, scale, goal, p.pass_mark), r = c.retake
  const [pick, setPick] = useState<number | null>(null), [trial, setTrial] = useState<number | null>(null)
  const put = (k: Slot | Term | 'ex' | 'su' | 'acc', n: number | null) => {
    const scores = { ...g.scores }
    if (n == null) delete scores[k]; else scores[k] = n
    update('subjects', s.id, { grading: { ...g, scores } })
  }
  const acc = g.scores?.acc
  // Lo que supone que sacará en lo que falta de los cortes: su promedio, hasta que elija otra nota.
  const rest = pick ?? c.average ?? p.pass_mark
  const need = examNeeded(c, goal, rest), open = c.exam == null, plan = s.target_grade != null ? 'llegar a tu meta' : 'aprobar'
  const reach = need <= scale
  const [big, tag] = c.final != null ? [dec(c.final), 'nota final']
    : !open ? [dec(termsNeeded(c, goal)), 'mínimo en lo que falta de los cortes']
    : c.outcome === 'vacia' ? ['–', 'mínimo en el examen'] : c.outcome === 'imposible' || !reach ? ['No alcanza', `ni con ${dec(scale)} en el examen`] : [dec(need), 'mínimo en el examen']
  // Si solo falta un corte entero, se le llama por su nombre.
  const empty = TERMS.filter(([t]) => c.terms[t].done < 1), where = empty.length === 1 && c.terms[empty[0][0]].value == null ? `en el ${empty[0][1].toLowerCase()}` : 'en lo que falta de los cortes'
  const ifRest = c.pending ? `Si sacas ${dec(rest)} ${where}, ` : ''
  const say = c.outcome === 'vacia' ? 'Escribe tu nota final actual, y aquí verás cuánto necesitas en el examen.'
    : c.outcome === 'supletorio' ? `Todavía puedes aprobar con ${dec(p.pass_mark)}.`
    : r && c.outcome === 'aprobada' ? 'Aprobaste la materia. Felicidades.'
    : r ? r.need > scale ? `Terminaste en ${dec(r.before)}. Habla con tu docente para saber qué opciones tienes.` : `Faltó para llegar a ${dec(p.pass_mark)}. Consulta con tu docente si tienes otra opción.`
    : c.outcome === 'reprobada' && c.final! >= p.pass_mark ? `Aprobaste la materia, aunque faltó para tu meta de ${dec(goal)}.`
    : c.outcome === 'aprobada' ? s.target_grade != null ? `Llegaste a tu meta de ${dec(goal)}. Felicidades.` : 'Aprobaste la materia. Felicidades.'
    : c.outcome === 'reprobada' ? `Faltó para llegar a ${dec(goal)}. Consulta con tu docente si tienes otra opción.`
    : c.outcome === 'lograda' ? `Ya aseguraste ${s.target_grade != null ? 'tu meta' : 'aprobar'} (${dec(goal)}), pase lo que pase en lo que falta.`
    : c.outcome === 'imposible' ? `La nota más alta que todavía puedes alcanzar es ${dec(c.max)}, y necesitas ${dec(goal)}.`
    : !open ? `Necesitas ese promedio en el ${dec(two(c.pending))}% que falta para ${plan} (${dec(goal)}).`
    : !reach ? `${ifRest}el examen no alcanza para ${plan} (${dec(goal)}). Necesitas subir esa nota.`
    : need === 0 ? `${ifRest}ya llegas a ${dec(goal)} sin contar el examen.`
    : `${ifRest || (acc != null ? `Llevas ${dec(acc)} de ${dec(accMax(scale))}: ` : 'Con tus dos cortes, ')}necesitas al menos ${dec(need)} sobre ${dec(scale)} en el examen para ${plan} (${dec(goal)}).`
  const passNeed = s.target_grade != null && s.target_grade > p.pass_mark && open && c.outcome !== 'vacia' ? examNeeded(c, p.pass_mark, rest) : null
  const f = forecast(c, g, items, scale), tips = advice(c, g, items, scale, goal)
  const exam = tasks.filter((t) => t.subject_id === s.id && t.kind === 'examen' && !t.done && t.due_date && t.due_date >= today()).sort((a, b) => a.due_date!.localeCompare(b.due_date!))[0]
  const guesses = [1, .9, .8, .7, .6].map((x) => two(x * scale))
  const sim = trial ?? Math.min(scale, Math.ceil((c.outcome === 'vacia' ? p.pass_mark : need) * 10) / 10), end = finalWith(c, rest, sim), pass = end >= p.pass_mark
  return <>
    <div className="grade-top course-top">{c.outcome !== 'vacia' && <p><b className={`big num ${/\d/.test(big) ? '' : 'words'}`}>{big}</b><span className="muted">{tag}</span></p>}
      <div className="grow"><GradeRibbon value={c.average} scale={scale} mark={goal} label={s.name} /><p role="status">{say}</p>
        {passNeed != null && <p className="small muted course-pass">{passNeed === 0 ? 'Para aprobar ya tienes los puntos.' : passNeed > scale ? `Para aprobar (${dec(p.pass_mark)}) tampoco alcanza con el examen.` : `Para aprobar (${dec(p.pass_mark)}) basta con ${dec(passNeed)}.`}</p>}</div></div>
    <label className="acc"><span className="grow"><b>Nota final actual</b><small className="muted">Lo que llevas acumulado en el SGA entre los dos cortes, de 0 a {dec(accMax(scale))}.</small></span>
      <Num className="input num" label="Nota final actual" max={accMax(scale)} value={acc} placeholder={c.pending || c.outcome === 'vacia' ? 'Ej. 5,6' : dec(two(c.base))} onChange={(n) => put('acc', n)} /></label>
    <p className="small muted acc-or">{acc != null ? 'Cuenta esta nota. Bórrala para calcular con los cortes.' : 'O escribe la nota de cada corte:'}</p>
    <div className="terms" data-off={acc != null || undefined}>
      {TERMS.map(([t, name, w]) => { const v = c.terms[t], detail = PARTS.some(([k]) => g.scores?.[`${t}${k}`] != null || items.some((i) => i.slot === `${t}${k}`) || g.groups?.[`${t}${k}`]?.length), n0 = acc == null ? termNeed(v, goal) : null
        return <section key={t} className="term" aria-label={name}>
          <header><h3>{name}</h3><span className="muted small">{w}%</span></header>
          <Num className="input num term-score" label={`Nota del ${name.toLowerCase()}`} max={scale} value={g.scores?.[t]} placeholder={v.value == null ? 'Nota del SGA' : dec(two(v.value))} onChange={(n) => put(t, n)} />
          {!v.direct && v.value != null && <p className="small muted">{v.done < 1 ? `Calculada con ${Math.round(v.done * 100)}% del corte` : 'Calculada con sus tres partes. Cuando salga la del SGA, escríbela aquí.'}</p>}
          {n0 != null && <p className="small term-need">{n0 === 0 ? `Ya aseguraste ${dec(goal)} en este corte.` : n0 > scale ? `Lo más alto que puede cerrar es ${dec(two(v.value! * v.done + scale * (1 - v.done)))}.` : <>Para cerrarlo en {dec(goal)}: <b className="num">{dec(n0)}</b> en lo que falta.</>}</p>}
          {v.direct && detail && <p className="small muted">Cuenta esta nota. Bórrala para usar las partes.</p>}
          <details open={detail || undefined}><summary>Partes y ponderaciones</summary>
            <ul data-off={v.direct || undefined}>{PARTS.map(([k, part, pw]) => { const slot = `${t}${k}` as Slot, x = partOf(slot, g, items, scale), n = items.filter((i) => i.slot === slot).length
              return <li key={k}><span className="grow">{part}<small className="muted">{pw}%{n > 0 && ` · ${n} ${n === 1 ? 'actividad' : 'actividades'}`}{(g.groups?.[slot]?.length ?? 0) > 0 && ` · ${g.groups![slot]!.length} ${g.groups![slot]!.length === 1 ? 'grupo' : 'grupos'}`}</small></span>
                <Num label={`${part}, ${name.toLowerCase()}`} max={scale} value={g.scores?.[slot]} placeholder={x.value == null ? '–' : dec(two(x.value))} onChange={(v2) => put(slot, v2)} />
                <button className="icon-btn" aria-label={`Actividades y ponderaciones de ${part.toLowerCase()}, ${name.toLowerCase()}`} title="Actividades y ponderaciones" onClick={() => openLeaf(`${part}, ${name.toLowerCase()}`, <Activities subject={s.id} slot={slot} />, { wide: true })}><ListPlusIcon size={19} /></button></li> })}</ul></details>
        </section> })}
      <section className="term" aria-label="Examen final">
        <header><h3>Examen final</h3><span className="muted small">{EXAM}%</span></header>
        <Num className="input num term-score" label="Nota del examen final" max={scale} value={c.exam} placeholder={open && c.outcome === 'posible' && reach ? `Mínimo ${dec(need)}` : 'Aún sin nota'} onChange={(n) => put('ex', n)} />
        {open && <p className="small muted">{exam ? `${exam.title}: ${countdown(exam.due_date!).toLowerCase()}.` : 'Agenda la fecha para ver cuántos días faltan.'}</p>}
        {open && <div className="term-go">
          {!exam && <button className="btn tight" onClick={() => openTask(null, { title: `Examen final de ${s.name}`.slice(0, 120), kind: 'examen', area: 'universidad', priority: 'alta', subject_id: s.id })}>Agendar examen</button>}
          <button className="btn tight" onClick={() => go('/concentracion')}><HourglassMediumIcon size={16} />Estudiar ahora</button></div>}
      </section>
      {/* Discreto a propósito: solo aparece cuando hace falta y no se anuncia en ningún otro lugar. */}
      {r && (r.need <= scale || r.score != null) && <label className="retake"><span className="grow">Supletorio<small className="muted">Desde {dec(r.need)} apruebas. La nota final queda máximo en {dec(p.pass_mark)}.</small></span>
        <Num className="input num" label="Nota del supletorio" max={scale} value={r.score} placeholder="–" onChange={(n) => put('su', n)} /></label>}
    </div>
    {f && <section className="forecast" aria-label="Pronóstico">
      <h3>Pronóstico</h3>
      <p>Si sigues como vas, terminarías con <b className="num">{dec(f.final)}</b>. {f.final >= goal ? s.target_grade != null ? 'Llegas a tu meta.' : 'Apruebas.' : f.high >= goal ? `Con un punto más en lo que falta llegas a ${dec(goal)}.` : `Para llegar a ${dec(goal)} hace falta subir más de un punto en lo que queda.`}</p>
      <div className="outlook">{([['Un punto menos', f.low], ['Como vas', f.final], ['Un punto más', f.high]] as const).map(([k, n]) => <p key={k} data-now={k === 'Como vas' || undefined}><b className="num">{dec(n)}</b><span>{k}</span></p>)}</div>
      <p className="small muted">{f.terms && <>Primer corte {dec(f.terms.c1)}, segundo corte {dec(f.terms.c2)}{open && `, examen ${dec(f.exam)}`}. </>}{c.graded < 20 ? `Todavía es pronto: solo tienes calificado el ${dec(two(c.graded))}% de la nota final.` : `Sale del ${dec(two(c.graded))}% que ya tienes calificado, estimando lo que falta con tus notas más parecidas.`}</p>
    </section>}
    {c.final == null && c.outcome !== 'vacia' && <section className="what-if" aria-label="Prueba escenarios">
      <h3>¿Y si…?</h3>
      {c.pending > 0 && <div className="stack" style={{ gap: 8 }}><p className="small muted">Si {where} saco… {open ? 'necesito en el examen:' : 'termino con:'}</p>
        <div className="guesses" role="group" aria-label={`Nota ${where}`}>{guesses.map((n) => { const x = examNeeded(c, goal, n); return <button key={n} aria-pressed={two(rest) === n} onClick={() => { setPick(n); setTrial(null) }}><b className="num">{dec(n)}</b><span className="num">{!open ? dec(finalWith(c, n, 0)) : x === 0 ? 'Ya llegas' : x > scale ? 'No alcanza' : dec(x)}</span></button> })}</div></div>}
      {open && <label className="trial"><span>Si en el examen saco <b className="num">{dec(sim)}</b></span>
        <input type="range" min={0} max={scale} step={scale / 100} value={sim} onChange={(e) => setTrial(two(Number(e.target.value)))} aria-valuetext={`${dec(sim)}: terminarías con ${dec(end)}`} />
        <span>{c.pending > 0 && <span className="muted">y {dec(rest)} {where}, </span>}termino con <b className="num">{dec(end)}</b> <span className={`tag ${pass ? 'good' : 'late'}`}>{pass ? 'Apruebas' : 'No alcanza'}</span></span></label>}
    </section>}
    {tips.length > 0 && <section className="tips"><h3>Sugerencias</h3><ul>{tips.map((t) => <li key={t}>{t}</li>)}</ul></section>}
  </>
}
