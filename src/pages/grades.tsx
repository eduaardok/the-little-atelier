import { Link, useSearchParams } from 'react-router'
import { useProfile, useTable } from '../lib/db'
import { examNeeded, overall, subjectGrade } from '../lib/grades'
import { dec } from '../lib/labels'
import { Empty, PageHead } from '../ui/kit'
import { GradeBook, GradeRibbon } from '../ui/gradebook'

export default function Grades() {
  const p = useProfile()!, items = useTable('grade_items'), subjects = useTable('subjects').filter((s) => !s.archived)
  const [q, setQ] = useSearchParams()
  const sel = subjects.find((s) => s.id === q.get('m')) ?? subjects[0]
  const avg = overall(subjects, items, p.grade_scale, p.pass_mark)
  if (!sel) return <div className="page"><PageHead title="My Grades" sub="Calificaciones" /><section className="panel"><Empty title="Primero, tus materias" action={<Link className="btn main" to="/universidad">Ir a My University</Link>}>Crea tus materias y aquí podrás registrar notas, porcentajes y metas.</Empty></section></div>
  return <div className="page">
    <PageHead title="My Grades" sub={avg == null ? 'Calificaciones' : `Promedio general: ${dec(avg)} sobre ${dec(p.grade_scale)}`} />
    <div className="grades">
      <section className="panel"><header><h2>Rendimiento</h2></header><ul>{subjects.map((s) => { const g = subjectGrade(s, items.filter((i) => i.subject_id === s.id), p.grade_scale, p.pass_mark), c = g.course, goal = s.target_grade ?? p.pass_mark; return <li key={s.id}><button className="grade-row" data-c={s.color} aria-pressed={s.id === sel.id} onClick={() => { setQ({ m: s.id }, { replace: true }); if (matchMedia('(max-width: 1160px)').matches) setTimeout(() => document.querySelector('.gradebook')?.scrollIntoView({ block: 'start' }), 60) }}><span className="row"><i className="dot" /><span className="grow clip">{s.name}</span><b className="num">{g.average == null ? '–' : dec(g.average)}</b></span><GradeRibbon label={s.name} value={g.average} scale={p.grade_scale} mark={goal} />{c && c.exam == null && !c.pending && c.outcome !== 'vacia' && <span className={`small grade-need ${c.outcome === 'imposible' ? 'warn' : 'muted'}`}>{c.outcome === 'lograda' ? 'Ya llegaste sin el examen' : c.outcome === 'imposible' ? 'No alcanza ni con el examen' : `Mínimo en el examen: ${dec(examNeeded(c, goal))}`}</span>}</button></li> })}</ul></section>
      <GradeBook key={sel.id} subject={sel} />
    </div>
  </div>
}
