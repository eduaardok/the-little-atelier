import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ArrowLeftIcon, ArrowUUpLeftIcon, CaretRightIcon, EraserIcon, FlowerLotusIcon, FolderIcon, FolderPlusIcon, HighlighterIcon, ImageIcon, ListBulletsIcon, ListChecksIcon, MagnifyingGlassIcon, PencilSimpleIcon, PlusIcon, PushPinIcon, TextHIcon, TrashIcon, XIcon } from '@phosphor-icons/react'
import { add, getState, remove, removeWithUndo, update, useTable } from '../lib/db'
import type { ImageBlock, Note, NoteBlock, NoteItem, NoteKind } from '../lib/types'
import { docOf, images, paint, PENS, shift, textOf, type Pen } from '../lib/notedoc'
import { coverVars, lookOf, lookVars } from '../lib/notelook'
import { foldersIn, noteAt, notesIn, pathOf, placeOf, type Place } from '../lib/folders'
import { erase, MAX_FILE, upload } from '../lib/media'
import { at, fmtLong, iso, localDate, nowTime, relative } from '../lib/dates'
import { label, NOTE_KIND } from '../lib/labels'
import { Check, Empty, Field, Grow, PageHead, Seg, Select, SubjectTag } from '../ui/kit'
import { Decorate, Edge, ImagePanel } from '../ui/decorate'
import { editFolder, newFolder, openMove, Tiles, usePlaceName } from '../ui/folders'
import { NoteText, type TextApi } from '../ui/notetext'
import { confirmLeaf } from '../ui/sheet'

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export default function Notes() {
  const notes = useTable('notes'), subjects = useTable('subjects'), folders = useTable('note_folders'), where = usePlaceName()
  const [q, setQ] = useSearchParams(), [text, setText] = useState(''), [kind, setKind] = useState<'' | NoteKind>(''), [side, setSide] = useState(false)
  const sel = notes.find((n) => n.id === q.get('n'))
  // El lugar abierto vive en la dirección: el botón Atrás del celular sube de carpeta. Si ya no existe, vuelve al inicio.
  const c = (q.get('c') ?? '') as Place, id = c.slice(2)
  const place: Place = c.startsWith('f:') ? (folders.some((f) => f.id === id) ? c : '') : c.startsWith('s:') ? (subjects.some((s) => s.id === id) ? c : '') : c === 'personal' ? c : ''
  const path = place.startsWith('f:') ? pathOf(folders, id) : [], folder = path.at(-1), subject = subjects.find((s) => s.id === (place.startsWith('s:') ? id : path[0]?.subject_id))
  const open = (p: Place, n?: string) => { setSide(false); setQ({ ...(p ? { c: p } : {}), ...(n ? { n } : {}) }) }
  const words = norm(text.trim())
  const list = useMemo(() => notesIn(notes, folders, place, !!words || !!kind).filter((n) => (!kind || n.kind === kind) && norm([n.title, n.body, ...n.items.map((i) => i.text)].join(' ')).includes(words))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at)), [notes, folders, place, kind, words])
  const create = () => { const n = add('notes', { kind: kind || 'nota', ...noteAt(folders, place), items: kind === 'lista' ? [{ id: crypto.randomUUID(), text: '', done: false }] : [] }); setText(''); open(place, n.id) }
  const crumbs: [Place, string][] = [['', 'Mis notas'], ...(place === 'personal' ? [['personal', 'Personales'] as [Place, string]] : []), ...(subject ? [[`s:${subject.id}`, subject.name] as [Place, string]] : []), ...path.map((f) => [`f:${f.id}`, f.name] as [Place, string])]
  return <div className="page notes" data-open={!!sel || undefined} data-side={(!!sel && side) || undefined}>
    <PageHead title="My Notes" sub="Apuntes y notas"><button className="btn main" onClick={create}><PlusIcon size={18} />Nueva nota</button></PageHead>
    <div className="notes-grid">
      <section className="note-list">
        <div className="search-in"><MagnifyingGlassIcon size={18} /><input type="search" placeholder={place ? `Buscar en ${crumbs.at(-1)![1]}` : 'Buscar en mis notas'} aria-label="Buscar en mis notas" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <Seg label="Tipo" value={kind} options={[['', 'Todas'], ['nota', 'Notas'], ['lista', 'Listas'], ['idea', 'Ideas'], ['recordatorio', 'Avisos']]} onChange={setKind} />
        <div className="here"><nav aria-label="Dónde estás" ref={(e) => { if (e) e.scrollLeft = e.scrollWidth }}>{crumbs.map(([p, t], i) => <span key={p}>{i > 0 && <CaretRightIcon size={13} />}<button aria-current={i === crumbs.length - 1 ? 'page' : undefined} onClick={() => open(p)}>{t}</button></span>)}</nav>
          {folder && <button className="icon-btn" aria-label={`Editar la carpeta ${folder.name}`} title="Editar carpeta" onClick={() => editFolder(folder, (p) => open(p))}><PencilSimpleIcon size={19} /></button>}
          {place !== 'personal' && <button className="icon-btn" aria-label={path.length ? 'Nueva subcarpeta' : 'Nueva carpeta'} title={path.length ? 'Nueva subcarpeta' : 'Nueva carpeta'} onClick={() => newFolder(place)}><FolderPlusIcon size={21} /></button>}</div>
        <div className="note-scroll">
          {!words && !kind && <Tiles place={place} onOpen={(p) => open(p)} />}
          {!place && !words && !kind && list.length > 0 && <h2 className="note-all">Todas las notas</h2>}
          <ul>{list.map((n) => { const at = placeOf(n, folders); return <li key={n.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/nota', n.id); e.dataTransfer.effectAllowed = 'move' }}><button className="note-item" aria-pressed={n.id === sel?.id} onClick={() => open(place, n.id)}><span className="nb-cover" style={coverVars(lookOf(n.look))} aria-hidden><i /></span><span className="nb-item"><span className="row"><b className="grow clip">{n.title || 'Sin título'}</b>{n.pinned && <PushPinIcon size={15} weight="fill" />}</span><span className="muted small two-lines">{n.body || n.items.map((i) => i.text).filter(Boolean).join(', ') || (n.doc?.some((b) => b.t === 'i') ? 'Con imágenes' : 'Vacía')}</span><span className="row meta"><span className="muted small">{relative(localDate(n.updated_at))}</span>
            {at !== place && (at.startsWith('f:') ? <span className="tag" data-c={folders.find((f) => f.id === n.folder_id)?.color} title={where(at)}><FolderIcon size={13} weight="fill" /><span className="clip">{folders.find((f) => f.id === n.folder_id)?.name}</span></span> : <SubjectTag id={n.subject_id} />)}</span></span></button></li> })}</ul>
          {!list.length && (words || kind ? <Empty title="Nada coincide">Prueba con otra palabra o quita los filtros.</Empty> : !notes.length ? <Empty title="Tu primer apunte">Guarda apuntes de clase, ideas para tus proyectos, listas de materiales.</Empty> : place && <Empty title={foldersIn(folders, place).length ? 'Sin notas sueltas aquí' : 'Todavía está vacía'}>Crea una nota aquí o mueve una desde su botón de carpeta.</Empty>)}
        </div>
      </section>
      {sel ? <Editor key={sel.id} n={sel} back={() => open(place)} side={side} setSide={setSide} /> : <section className="panel note-paper"><Empty title="Elige una nota">O crea una nueva. Todo se guarda mientras escribes.</Empty></section>}
    </div>
  </div>
}
interface Snap { title: string; body: string; doc: Note['doc']; look: Note['look'] }
function Editor({ n, back, side, setSide }: { n: Note; back: () => void; side: boolean; setSide: (on: boolean) => void }) {
  const set = (p: Partial<Note>) => update('notes', n.id, p)
  const items = (f: (l: NoteItem[]) => NoteItem[]) => set({ items: f(n.items) })
  const [focus, setFocus] = useState(''), where = usePlaceName(), here = placeOf(n, useTable('note_folders'))
  const insert = (after?: string) => { const it = { id: crypto.randomUUID(), text: '', done: false }; setFocus(it.id); items((l) => { const i = after ? l.findIndex((x) => x.id === after) + 1 : l.length; return [...l.slice(0, i), it, ...l.slice(i)] }) }
  const remind = n.remind_at ? new Date(n.remind_at) : null, rd = remind ? iso(remind) : '', rt = remind ? `${String(remind.getHours()).padStart(2, '0')}:${String(remind.getMinutes()).padStart(2, '0')}` : ''

  const doc = useMemo(() => docOf(n), [n.doc, n.body]), look = useMemo(() => lookOf(n.look), [n.look]) // eslint-disable-line
  const [pen, setPen] = useState<Pen | 'no' | null>(null), [picked, setPicked] = useState<string | null>(null), [busy, setBusy] = useState(false), [undos, setUndos] = useState(0)
  const text = useRef<TextApi>(null), file = useRef<HTMLInputElement>(null), sheet = useRef<HTMLElement>(null), past = useRef<Snap[]>([]), typed = useRef(0), seen = useRef(new Set<string>())
  const pic = images(doc).find((b) => b.id === picked)
  const now = () => getState().data.notes.find((x) => x.id === n.id) ?? n
  /** Guarda cómo estaba la nota, para poder deshacer. */
  const snap = () => { const { title, body, doc: d, look: l } = now(); past.current = [...past.current.slice(-59), { title, body, doc: d ?? null, look: l ?? {} }]; setUndos(past.current.length) }
  const snapTyping = () => { if (Date.now() - typed.current > 1500) snap(); typed.current = Date.now() }
  const write = (d: NoteBlock[]) => set({ doc: d, body: textOf(d) })
  const change = (d: NoteBlock[]) => { snap(); typed.current = 0; write(d) }
  const undo = () => { const s = past.current.pop(); setUndos(past.current.length); typed.current = 0; if (s) { set(s); setPicked(null) } }
  const editPic = (p: Partial<ImageBlock>, id = picked) => change(doc.map((b) => (b.t === 'i' && b.id === id ? { ...b, ...p } : b)))
  const pick = (id: string | null) => { setPicked(id); if (id) setSide(true); else if (picked) setSide(false) }
  const decorate = () => { setPen(null); setPicked(null); setSide(!side || !!pic); if (!side && matchMedia('(max-width: 719px)').matches) sheet.current?.scrollIntoView({ block: 'start' }) }
  const highlight = () => {
    const s = text.current?.selection() ?? null; setPicked(null); setSide(false)
    if (s) change(paint(doc, s[0], s[1], 'rosa'))
    setPen(pen && !s ? null : 'rosa')
  }
  const addFiles = async (list: File[]) => {
    const files = list.filter((f) => f.type.startsWith('image/')); if (!files.length) return
    if (busy) return
    const at = text.current?.at(); let bad = 0; setBusy(true); setPen(null)
    for (const [i, f] of files.entries()) {
      try {
        if (f.size > MAX_FILE) throw new Error('grande')
        const u = await upload(f, 'notas', 1600)
        if (!u.width || !u.height) { erase([u.path, u.thumb_path]); throw new Error('formato') }
        const b: ImageBlock = { t: 'i', id: crypto.randomUUID(), path: u.path, thumb: u.thumb_path, ratio: Math.round((u.height / u.width) * 1000) / 1000, w: 55, side: 'c', frame: 'cinta' }
        // La nota pudo cambiar mientras subía: se parte de lo último guardado. Si se borró, la imagen también.
        const cur = getState().data.notes.find((x) => x.id === n.id); if (!cur) { erase([u.path, u.thumb_path]); break }
        const d = docOf(cur), to = at == null ? d.length : Math.min(d.length, at + 1 + i)
        change([...d.slice(0, to), b, ...d.slice(to)])
        if (alive.current) { setPicked(b.id); setSide(true) }
      } catch (e) { console.error(e); bad++ }
    }
    setBusy(false)
    if (bad) toast.error(bad === 1 ? 'Una imagen no se pudo subir' : `${bad} imágenes no se pudieron subir`, { description: 'Revisa tu conexión y que sea una foto JPG o PNG de menos de 50 MB.' })
  }
  // Las imágenes quitadas se borran al salir de la nota, cuando ya no se puede deshacer.
  const alive = useRef(true)
  useEffect(() => { for (const b of images(doc)) seen.current.add(JSON.stringify([b.path, b.thumb])) }, [doc])
  useEffect(() => { alive.current = true; return () => { alive.current = false; const cur = getState().data.notes.find((x) => x.id === n.id); if (!cur) return; const keep = new Set(images(docOf(cur)).map((b) => b.path)); erase([...seen.current].map((s) => JSON.parse(s) as string[]).filter(([p]) => !keep.has(p)).flat()) } }, []) // eslint-disable-line
  const drop = () => {
    if (!seen.current.size) { back(); return removeWithUndo('notes', n, 'Nota eliminada') }
    confirmLeaf('¿Eliminar esta nota?', 'Se borrará para siempre, junto con sus imágenes.', 'Eliminar nota', () => { const files = [...seen.current].flatMap((s) => JSON.parse(s) as string[]); back(); remove('notes', n.id); erase(files) })
  }
  const hold = (e: React.PointerEvent) => e.preventDefault() // no pierde lo seleccionado ni cierra el teclado

  return <>
    {pic ? <ImagePanel pic={pic} onPic={editPic} onMove={(by) => change(shift(doc, pic.id, by))} onDelete={() => { change(doc.filter((b) => b !== pic)); setPicked(null); setSide(false) }} onClose={() => { setPicked(null); setSide(false) }} />
      : side && <Decorate look={look} onLook={(l) => { snap(); set({ look: l }) }} onClose={() => setSide(false)} />}
    <article className="nb-desk" onKeyDown={(e) => { if (e.key === 'Escape' && (pen || side)) { setPen(null); setPicked(null); setSide(false) } if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !(e.target as HTMLElement).closest('.checklist')) { e.preventDefault(); undo() } }}>
      <div className="row note-tools"><button className="icon-btn only-small" aria-label="Volver a mis notas" onClick={back}><ArrowLeftIcon /></button><Select label="Tipo de nota" value={n.kind} options={NOTE_KIND} onChange={(kind) => set({ kind })} /><button className="input place-in" aria-label={`Guardada en ${where(here)}. Cambiar de lugar`} title={where(here)} onClick={() => openMove(n, here)}><FolderIcon size={17} /><span className="clip">{where(here).split(' / ').at(-1)}</span></button><span className="grow" />
        <button className="icon-btn" aria-pressed={n.pinned} aria-label={n.pinned ? 'Quitar de fijadas' : 'Fijar arriba'} onClick={() => set({ pinned: !n.pinned })}><PushPinIcon weight={n.pinned ? 'fill' : 'light'} /></button>
        <button className="icon-btn" aria-label="Añadir lista de pendientes" onClick={() => insert()}><ListChecksIcon /></button>
        <button className="icon-btn" aria-label="Eliminar nota" onClick={drop}><TrashIcon /></button></div>
      <div className="nb-bar"><div role="toolbar" aria-label="Editar la nota">
        <button aria-pressed={!!pen} onPointerDown={hold} onClick={highlight}><HighlighterIcon />Resaltar</button>
        <button disabled={busy} aria-busy={busy} onClick={() => file.current!.click()}><ImageIcon />{busy ? 'Subiendo…' : 'Imagen'}</button>
        <button aria-pressed={side && !pic} onClick={decorate}><FlowerLotusIcon />Decorar</button>
        <button disabled={!!pen} onPointerDown={hold} onClick={() => text.current?.kind('h')}><TextHIcon />Subtítulo</button>
        <button disabled={!!pen} onPointerDown={hold} onClick={() => text.current?.kind('l')}><ListBulletsIcon />Viñeta</button>
        <button disabled={!undos} onPointerDown={hold} onClick={undo}><ArrowUUpLeftIcon />Deshacer</button></div>
        {pen && <div className="nb-pens" role="group" aria-label="Color del resaltador">{PENS.map(([k, t]) => <button key={k} data-m={k} aria-label={t} title={t} aria-pressed={pen === k} onClick={() => setPen(k)}><i /></button>)}
          <button aria-label="Borrar resaltado" title="Borrar resaltado" aria-pressed={pen === 'no'} onClick={() => setPen('no')}><EraserIcon /></button><span className="muted small">Desliza sobre las palabras</span><button className="btn quiet tight" onClick={() => setPen(null)}>Listo</button></div>}</div>
      <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles([...(e.target.files ?? [])]); e.target.value = '' }} />
      <section ref={sheet} className="nb-sheet" style={lookVars(look)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void addFiles([...e.dataTransfer.files]) }}>
        <span className="nb-doodles" />{look.head === 'no' ? null : <span className="nb-head" />}
        <div className="nb-top"><div className="nb-name"><Grow key={look.tf} className="note-title" data-tf={look.tf} aria-label="Título" placeholder="Título" maxLength={200} value={n.title} onChange={(e) => { snapTyping(); set({ title: e.target.value.replace(/\n/g, ' ') }) }} />{look.mini !== 'no' && <span className="nb-mini" />}</div>
          <p className="muted small">{label(NOTE_KIND, n.kind)}, editada {relative(localDate(n.updated_at)).toLowerCase()}</p>
          {n.kind === 'recordatorio' && <div className="two"><Field label="Avisarme el"><input type="date" className="input" value={rd} onChange={(e) => set({ remind_at: e.target.value ? at(e.target.value, rt || '09:00').toISOString() : null })} /></Field><Field label="A las"><input type="time" className="input" disabled={!rd} value={rt} onChange={(e) => e.target.value && set({ remind_at: at(rd, e.target.value).toISOString() })} /></Field>{remind && remind.getTime() < Date.now() && <p className="muted small">Este aviso ya pasó ({fmtLong(rd)}, {rt}). Son las {nowTime()}.</p>}</div>}
          {n.items.length > 0 && <ul className="checklist">{n.items.map((i) => <li key={i.id}><Check on={i.done} label={i.text || 'Elemento'} onChange={(done) => items((l) => l.map((x) => (x.id === i.id ? { ...x, done } : x)))} />
            <input aria-label="Elemento de la lista" autoFocus={focus === i.id} data-done={i.done || undefined} value={i.text} placeholder="Elemento" onChange={(e) => items((l) => l.map((x) => (x.id === i.id ? { ...x, text: e.target.value } : x)))}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); insert(i.id) } else if (e.key === 'Backspace' && !i.text) { e.preventDefault(); items((l) => l.filter((x) => x.id !== i.id)) } }} />
            <button className="icon-btn" aria-label="Quitar elemento" onClick={() => items((l) => l.filter((x) => x.id !== i.id))}><XIcon size={16} /></button></li>)}<li><button className="btn quiet tight" onClick={() => insert()}><PlusIcon size={15} />Añadir elemento</button></li></ul>}</div>
        <div className="nb-paper" data-paper={look.paper}><NoteText api={text} doc={doc} pen={pen} picked={picked} font={look.bf} onType={(d) => { snapTyping(); write(d) }} onPaint={change} onPick={pick} onWidth={(id, w) => { if (images(doc).find((b) => b.id === id)?.w !== w) editPic({ w }, id) }} onFiles={(f) => void addFiles(f)} /></div>
        <Edge kind={look.edge} />
      </section>
    </article></>
}
