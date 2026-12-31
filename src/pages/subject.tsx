import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeftIcon, PlusIcon, PencilSimpleIcon, UploadSimpleIcon, LinkSimpleIcon, FileTextIcon, FilePdfIcon, FileImageIcon, FileZipIcon, CubeIcon } from '@phosphor-icons/react'
import { add, remove, useData, useProfile } from '../lib/db'
import type { FileKind, FileRow } from '../lib/types'
import { countdown, DAYS, fmtShort, localDate } from '../lib/dates'
import { dec, FILE_KIND, FILE_KIND_PLURAL, fileSize, label, STATUS } from '../lib/labels'
import { erase, MAX_FILE, openFile, upload, useSigned } from '../lib/media'
import { pathOf } from '../lib/folders'
import { subjectGrade } from '../lib/grades'
import { Card, openProject, openSubject, openTask } from '../ui/forms'
import { Empty, Field, Foot, LeafForm, Ribbon, Seg, Select, useDraft } from '../ui/kit'
import { BusyButton, closeLeaf, confirmLeaf, openLeaf } from '../ui/sheet'
import { byUrgency, TaskList } from '../ui/entries'
import { QuickTask } from '../ui/quick'
import { GradeBook } from '../ui/gradebook'

const TABS = [['resumen', 'Resumen'], ['proyectos', 'Proyectos'], ['archivos', 'Archivos'], ['apuntes', 'Apuntes'], ['notas', 'Calificaciones']] as const
export default function SubjectPage() {
  const { id } = useParams(), go = useNavigate(), data = useData(), profile = useProfile()!
  const [q, setQ] = useSearchParams()
  const s = data.subjects.find((x) => x.id === id)
  const tab = (TABS.find(([k]) => k === q.get('ver'))?.[0] ?? 'resumen')
  useEffect(() => { if (s) document.title = `${s.name} · The Little Atelier` }, [s?.name])
  if (!s) return <div className="page"><Empty title="Esta materia ya no existe" action={<Link className="btn main" to="/universidad">Ver mis materias</Link>} /></div>
  const slots = data.class_slots.filter((c) => c.subject_id === id).sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time))
  const tasks = data.tasks.filter((t) => t.subject_id === id), projects = data.projects.filter((p) => p.subject_id === id), notes = data.notes.filter((n) => n.subject_id === id)
  const g = subjectGrade(s, data.grade_items.filter((i) => i.subject_id === id), profile.grade_scale, profile.pass_mark)
  const show = (ver: string) => setQ({ ver }, { replace: true })
  return <div className="page">
    <header className="subject-head" data-c={s.color}>
      <Link to="/universidad" className="row small"><ArrowLeftIcon size={16} />Mis materias</Link>
      <h1>{s.name}</h1>
      <p>{[s.teacher, s.credits && `${dec(s.credits)} créditos`].filter(Boolean).join(' · ') || 'Añade docente y horario'}</p>
      <button className="btn" onClick={() => openSubject(s, () => go('/universidad'))}><PencilSimpleIcon size={17} />Editar</button>
    </header>
    <Seg label="Contenido de la materia" value={tab} options={TABS} onChange={show} />
    {tab === 'resumen' && <div className="half">
      <Card title="Tareas" action={<button className="btn tight" onClick={() => openTask(null, { area: 'universidad', subject_id: id })}><PlusIcon size={16} />Con detalles</button>}>
        <QuickTask base={{ area: 'universidad', subject_id: id }} />
        {tasks.some((t) => !t.done) ? <TaskList compact tasks={tasks.filter((t) => !t.done).sort(byUrgency)} /> : <Empty title="Sin pendientes">Lo que añadas aquí también aparece en tu To-Do List y en el calendario.</Empty>}
      </Card>
      <div className="stack" style={{ gap: 20, alignContent: 'start' }}>
        <Card title="Horario">{slots.length ? <ul className="plain">{slots.map((c) => <li key={c.id}><b>{DAYS[c.weekday]}</b><span className="num">{c.start_time} a {c.end_time}</span><span className="muted">{c.room}</span></li>)}</ul> : <p className="muted">Aún sin horario. Añádelo desde Editar para verlo cada semana en tu agenda.</p>}</Card>
        <Card title="Calificación" action={<button className="btn tight" onClick={() => show('notas')}>Ver detalle</button>}>{g.average == null ? <p className="muted">Todavía no hay notas registradas.</p> : <p><b className="big">{dec(g.average)}</b> <span className="muted">promedio, con {dec(g.graded)}% calificado</span></p>}</Card>
        {s.description && <Card title="Sobre la materia"><p style={{ whiteSpace: 'pre-wrap' }}>{s.description}</p></Card>}
      </div>
    </div>}
    {tab === 'proyectos' && <Card title="Trabajos y proyectos" action={<button className="btn main tight" onClick={() => openProject(null, { subject_id: id })}><PlusIcon size={16} />Nuevo proyecto</button>}>
      {projects.length ? <ul className="projects two-col">{projects.map((p) => { const n = data.files.filter((f) => f.project_id === p.id).length, t = tasks.filter((x) => x.project_id === p.id); return <li key={p.id}><button onClick={() => openProject(p)}>
        <span className="row between"><span className="t">{p.title}</span><span className="tag">{label(STATUS, p.status)}</span></span>
        <span className="muted small">{[p.mode === 'grupal' ? `Grupal${p.members ? `: ${p.members}` : ''}` : 'Individual', p.due_date && `Entrega ${fmtShort(p.due_date)} (${p.status === 'entregado' ? 'lista' : countdown(p.due_date).toLowerCase()})`, p.presentation_date && `Exposición ${fmtShort(p.presentation_date)}`, t.length > 0 && `${t.filter((x) => x.done).length} de ${t.length} tareas`, n > 0 && `${n} ${n === 1 ? 'archivo' : 'archivos'}`].filter(Boolean).join(' · ')}</span>
        <Ribbon label={`Avance de ${p.title}`} value={p.progress} /></button></li> })}</ul>
        : <Empty title="Aún no hay proyectos">Crea trabajos individuales o grupales con su entrega, exposición y avance.</Empty>}</Card>}
    {tab === 'archivos' && <Files subject={s.id} />}
    {tab === 'apuntes' && <Card title="Apuntes" action={<div className="row"><Link className="btn quiet tight" to={`/notas?c=s:${id}`}>Ver carpetas</Link><button className="btn main tight" onClick={() => go(`/notas?c=s:${id}&n=${add('notes', { subject_id: id }).id}`)}><PlusIcon size={16} />Nuevo apunte</button></div>}>
      {notes.length ? <ul className="note-cards">{notes.map((n) => <li key={n.id}><Link to={`/notas?n=${n.id}`}><b>{n.title || 'Sin título'}</b>{n.folder_id && <span className="muted small">{pathOf(data.note_folders, n.folder_id).map((f) => f.name).join(' / ')}</span>}<p className="muted small">{n.body.slice(0, 130) || n.items.map((i) => i.text).join(', ').slice(0, 130)}</p></Link></li>)}</ul> : <Empty title="Sin apuntes todavía">Los apuntes de esta materia también viven en My Notes.</Empty>}</Card>}
    {tab === 'notas' && <GradeBook subject={s} />}
  </div>
}

const fileIcon = (f: FileRow) => (f.url ? LinkSimpleIcon : /pdf/.test(f.mime) ? FilePdfIcon : /^image/.test(f.mime) ? FileImageIcon : /zip|rar|7z/.test(f.mime + f.name) ? FileZipIcon : /\.(dwg|dxf|skp|rvt|3dm|obj|stl|blend|ifc|max)$/i.test(f.name) ? CubeIcon : FileTextIcon)
const openRow = async (f: FileRow) => { if (f.url) window.open(f.url, '_blank', 'noopener'); else if (!(await openFile(f.path!, f.name))) toast.error('No se pudo abrir el archivo', { description: 'Revisa tu conexión e inténtalo otra vez.' }) }

function Files({ subject }: { subject: string }) {
  const { files, projects } = useData()
  const mine = files.filter((f) => f.subject_id === subject).reverse(), own = projects.filter((p) => p.subject_id === subject)
  const [q] = useSearchParams()
  const [kind, setKind] = useState<'' | FileKind>(''), [proj, setProj] = useState('')
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const seen = useRef('')
  useEffect(() => { const f = files.find((x) => x.id === q.get('f')); if (f && seen.current !== f.id) { seen.current = f.id; openFileLeaf(f) } }, [q]) // eslint-disable-line
  const list = mine.filter((f) => (!kind || f.kind === kind) && (!proj || f.project_id === proj))
  const kinds = FILE_KIND.filter(([k]) => mine.some((f) => f.kind === k))
  const pick = (l: FileList | null) => { if (l?.length) openLeaf('Subir archivos', <UploadForm list={[...l]} subject={subject} project={proj || null} kind={kind || null} />) }
  return <section className={`panel ${drag ? 'dropping' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false) }} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files) }}>
    <header><h2>Archivos</h2><div className="row wrap"><button className="btn tight" onClick={() => openLeaf('Guardar un enlace', <LinkForm subject={subject} />)}><LinkSimpleIcon size={16} />Enlace</button><button className="btn main tight" onClick={() => input.current!.click()}><UploadSimpleIcon size={16} />Subir</button></div></header>
    <input ref={input} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
    {mine.length > 0 && <div className="filters"><Seg label="Tipo de archivo" value={kind} options={[['', 'Todo'], ...kinds.map(([k]) => [k, FILE_KIND_PLURAL[k]] as const)]} onChange={setKind} />
      {own.length > 0 && <Select label="Proyecto" value={proj} options={[['', 'Todos los proyectos'], ...own.map((p) => [p.id, p.title] as const)]} onChange={setProj} />}</div>}
    {list.length ? <ul className="files">{list.map((f) => <FileCard key={f.id} f={f} />)}</ul>
      : <Empty title={mine.length ? 'Nada con ese filtro' : 'Tu portafolio de la materia'}>Sube fotos de maquetas, planos, renders, PDF o material de estudio. También puedes arrastrarlos aquí. Hasta 50 MB cada uno.</Empty>}
  </section>
}
function FileCard({ f }: { f: FileRow }) {
  const url = useSigned(f.thumb_path), I = fileIcon(f)
  return <li><button className="file" onClick={() => openFileLeaf(f)}><span className="file-pic">{url ? <img src={url} alt="" loading="lazy" /> : <I size={38} weight="thin" />}</span><span className="t clip">{f.name}</span><span className="muted small">{label(FILE_KIND, f.kind)}{f.size ? ` · ${fileSize(f.size)}` : ''}</span></button></li>
}
function FileLeaf({ f }: { f: FileRow }) {
  const projects = useData().projects.filter((p) => p.subject_id === f.subject_id)
  const { d, set, ok } = useDraft('files', f, {}, (x) => !!x.name?.trim())
  const url = useSigned(f.mime.startsWith('image/') ? f.path : null)
  return <LeafForm onEnter={closeLeaf}><div className="leaf-body">
    {url && <img className="preview" src={url} alt={f.name} width={f.width ?? undefined} height={f.height ?? undefined} />}
    <Field label="Nombre"><input className="input" value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
    <div className="two"><Field label="Tipo"><Select value={d.kind!} options={FILE_KIND} onChange={(kind) => set({ kind })} /></Field>
      <Field label="Proyecto"><Select value={d.project_id ?? ''} options={[['', 'Ninguno'], ...projects.map((p) => [p.id, p.title] as const)]} onChange={(v) => set({ project_id: v || null })} /></Field></div>
    <p className="muted small">Guardado el {fmtShort(localDate(f.created_at))}{f.size ? `, ${fileSize(f.size)}` : ''}</p>
    <button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={() => void openRow(f)}>{f.url ? 'Abrir enlace' : 'Abrir archivo'}</button>
  </div><Foot isNew={false} ok={ok} create={() => {}} onDelete={() => confirmLeaf('¿Eliminar este archivo?', `“${f.name}” se borrará para siempre.`, 'Eliminar archivo', () => { closeLeaf(); remove('files', f.id); erase([f.path, f.thumb_path]) })} /></LeafForm>
}
const openFileLeaf = (f: FileRow) => openLeaf('Archivo', <FileLeaf f={f} />, { wide: true })

function UploadForm({ list, subject, project, kind: k0 }: { list: File[]; subject: string; project: string | null; kind: FileKind | null }) {
  const projects = useData().projects.filter((p) => p.subject_id === subject)
  const [kind, setKind] = useState<FileKind>(k0 ?? (list.every((f) => f.type.startsWith('image/')) ? 'avance' : 'documento')), [proj, setProj] = useState(project ?? ''), [n, setN] = useState(0)
  const big = list.filter((f) => f.size > MAX_FILE), fine = list.filter((f) => f.size <= MAX_FILE)
  const run = async () => {
    let bad = 0
    for (const f of fine) {
      try { const u = await upload(f, `materias/${subject}`, kind === 'plano' || kind === 'render' ? 3600 : 2200); add('files', { ...u, subject_id: subject, project_id: proj || null, kind, name: f.name.slice(0, 240) }) }
      catch (e) { console.error(e); bad++ }
      setN((x) => x + 1)
    }
    closeLeaf()
    if (bad) toast.error(`${bad} ${bad === 1 ? 'archivo no se pudo subir' : 'archivos no se pudieron subir'}`, { description: 'Revisa tu conexión y vuelve a intentarlo.' })
    else toast(fine.length === 1 ? 'Archivo guardado' : `${fine.length} archivos guardados`)
  }
  return <><div className="leaf-body">
    <ul className="plain">{list.map((f, i) => <li key={i}><span className="grow clip">{f.name}</span><span className={f.size > MAX_FILE ? 'tag late' : 'muted small'}>{f.size > MAX_FILE ? 'Supera 50 MB' : fileSize(f.size)}</span></li>)}</ul>
    {big.length > 0 && <p className="muted small">Los archivos muy pesados no se subirán. Puedes guardarlos en Drive y añadir el enlace.</p>}
    <div className="two"><Field label="¿Qué son?"><Select value={kind} options={FILE_KIND} onChange={setKind} /></Field>{projects.length > 0 && <Field label="Proyecto"><Select value={proj} options={[['', 'Ninguno'], ...projects.map((p) => [p.id, p.title] as const)]} onChange={setProj} /></Field>}</div>
    {n > 0 && <Ribbon label="Subiendo" value={(n / fine.length) * 100} />}
  </div><div className="leaf-foot"><button className="btn quiet" onClick={closeLeaf}>Cancelar</button><BusyButton run={run} disabled={!fine.length}>Subir</BusyButton></div></>
}
function LinkForm({ subject }: { subject: string }) {
  const fix = (u = '') => (/^https?:\/\//i.test(u) ? u : `https://${u}`), valid = (u?: string | null) => { try { return !!u?.trim() && new URL(fix(u.trim())).hostname.includes('.') } catch { return false } }
  const [url, setUrl] = useState(''), [name, setName] = useState(''), [kind, setKind] = useState<FileKind>('referencia')
  const save = () => { if (!valid(url)) return; const u = fix(url.trim()); add('files', { subject_id: subject, url: u, name: name.trim() || new URL(u).hostname, kind }); closeLeaf() }
  return <LeafForm onEnter={save}><div className="leaf-body"><Field label="Enlace"><input className="input" data-autofocus inputMode="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
    <div className="two"><Field label="Nombre"><input className="input" maxLength={240} value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="Tipo"><Select value={kind} options={FILE_KIND} onChange={setKind} /></Field></div></div>
    <Foot isNew ok={valid(url)} create={save} label="Guardar enlace" /></LeafForm>
}
