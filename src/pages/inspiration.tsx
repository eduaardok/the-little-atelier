import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { PlusIcon, PencilSimpleIcon, UploadSimpleIcon } from '@phosphor-icons/react'
import { add, remove, useTable } from '../lib/db'
import type { Board, Pin, PinCategory } from '../lib/types'
import { PIN_CATEGORY, label } from '../lib/labels'
import { erase, MAX_FILE, upload, useSigned } from '../lib/media'
import { Empty, Field, Foot, Grow, LeafForm, PageHead, Ribbon, Seg, Select, useDraft } from '../ui/kit'
import { BusyButton, closeLeaf, confirmLeaf, openLeaf } from '../ui/sheet'

export default function Inspiration() {
  const pins = useTable('pins'), boards = useTable('boards'), [q, setQ] = useSearchParams()
  const [cat, setCat] = useState<'' | PinCategory>(''), [drag, setDrag] = useState(false)
  const board = boards.find((b) => b.id === q.get('tablero')), input = useRef<HTMLInputElement>(null), seen = useRef('')
  const list = pins.filter((p) => (!cat || p.category === cat) && (!board || p.board_id === board.id)).reverse()
  const pick = useCallback((l: Iterable<File> | null | undefined) => { const f = [...(l ?? [])].filter((x) => x.type.startsWith('image/')); if (f.length) openLeaf(f.length === 1 ? 'Guardar imagen' : `Guardar ${f.length} imágenes`, <PinUpload list={f} board={board?.id ?? null} category={cat || 'arquitectura'} />, { wide: true }); else if (l && [...l].length) toast.error('Solo se pueden guardar imágenes aquí') }, [board?.id, cat])
  useEffect(() => { const paste = (e: ClipboardEvent) => { if (e.clipboardData?.files.length && !document.querySelector('dialog[open]')) pick(e.clipboardData.files) }; addEventListener('paste', paste); return () => removeEventListener('paste', paste) }, [pick])
  useEffect(() => {
    const p = pins.find((x) => x.id === q.get('pin'))
    if (p && seen.current !== p.id) { seen.current = p.id; openPin(p) }
    if (q.get('nueva')) { setQ({}, { replace: true }); openLeaf('Guardar imagen', <PinStart onPick={(f) => { closeLeaf(); pick(f) }} />) }
  }, [q]) // eslint-disable-line
  return <div className={`page ${drag ? 'dropping' : ''}`} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDrag(true) } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false) }} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files) }}>
    <PageHead title="Inspiration" sub="Galería de inspiración"><button className="btn" onClick={() => openLeaf('Nuevo tablero', <BoardForm row={null} />)}><PlusIcon size={18} />Tablero</button><button className="btn main" onClick={() => input.current!.click()}><UploadSimpleIcon size={18} />Subir imágenes</button></PageHead>
    <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
    {boards.length > 0 && <ul className="boards"><li><button aria-pressed={!board} onClick={() => setQ({})}><span className="board-pics"><Thumb p={pins.at(-1)} /><Thumb p={pins.at(-2)} /><Thumb p={pins.at(-3)} /></span><b>Todo</b><small className="muted num">{pins.length} imágenes</small></button></li>{boards.map((b) => { const l = pins.filter((p) => p.board_id === b.id); return <li key={b.id}><button aria-pressed={board?.id === b.id} onClick={() => setQ({ tablero: b.id })}><span className="board-pics"><Thumb p={l.at(-1)} /><Thumb p={l.at(-2)} /><Thumb p={l.at(-3)} /></span><b className="clip">{b.name}</b><small className="muted num">{l.length} {l.length === 1 ? 'imagen' : 'imágenes'}</small></button></li> })}</ul>}
    {board && <div className="row between"><div><h2>{board.name}</h2>{board.description && <p className="muted">{board.description}</p>}</div><button className="btn tight" onClick={() => openLeaf('Tablero', <BoardForm row={board} onGone={() => setQ({})} />)}><PencilSimpleIcon size={16} />Editar tablero</button></div>}
    {pins.length > 0 && <Seg label="Categoría" value={cat} options={[['', 'Todas'], ...PIN_CATEGORY]} onChange={setCat} />}
    {list.length ? <Masonry pins={list} /> : <section className="panel"><Empty title={pins.length ? 'Nada en esta selección' : 'Tu pared de inspiración'} action={<button className="btn main" onClick={() => input.current!.click()}>Subir imágenes</button>}>Fachadas, interiores, texturas, outfits, paletas. Sube, arrastra o pega una imagen con Ctrl V.</Empty></section>}
  </div>
}
function Thumb({ p }: { p?: Pin }) { const u = useSigned(p ? p.thumb_path ?? p.path : null); return <span>{u && <img src={u} alt="" />}</span> }
function Masonry({ pins }: { pins: Pin[] }) {
  const ref = useRef<HTMLDivElement>(null), [n, setN] = useState(3)
  useEffect(() => { const o = new ResizeObserver(([e]) => setN(Math.max(2, Math.min(5, Math.floor(e.contentRect.width / 225))))); o.observe(ref.current!); return () => o.disconnect() }, [])
  // Cada imagen va a la columna más corta: lo más reciente queda arriba, como en Pinterest.
  const cols = useMemo(() => { const c = Array.from({ length: n }, () => ({ h: 0, l: [] as Pin[] })); for (const p of pins) { const s = c.reduce((a, b) => (b.h < a.h - 0.01 ? b : a)); s.l.push(p); s.h += (p.height && p.width ? p.height / p.width : 1) + (p.title ? 0.2 : 0.06) } return c }, [pins, n])
  return <div className="masonry" ref={ref} style={{ '--n': n } as React.CSSProperties}>{cols.map((c, i) => <div key={i}>{c.l.map((p) => <PinCard key={p.id} p={p} />)}</div>)}</div>
}
function PinCard({ p }: { p: Pin }) {
  const u = useSigned(p.thumb_path ?? p.path)
  return <button className="pin" onClick={() => openPin(p)}><span className="pin-pic" style={{ aspectRatio: p.width && p.height ? `${p.width} / ${p.height}` : '1' }}>{u && <img src={u} alt={p.title || label(PIN_CATEGORY, p.category)} loading="lazy" />}</span>{p.title && <span className="t clip">{p.title}</span>}</button>
}
const boardOptions = (b: Board[]) => [['', 'Sin tablero'], ...b.map((x) => [x.id, x.name] as const)] as [string, string][]
function PinLeaf({ p }: { p: Pin }) {
  const boards = useTable('boards'), url = useSigned(p.path), small = useSigned(p.thumb_path)
  const { d, set } = useDraft('pins', p, {}, () => true)
  const link = /^https?:\/\/\S+$/i.test(d.source_url ?? '') ? d.source_url : null
  return <LeafForm onEnter={closeLeaf}><div className="leaf-body pin-leaf"><img src={url ?? small ?? undefined} alt={p.title || 'Imagen guardada'} width={p.width ?? undefined} height={p.height ?? undefined} />
    <div className="stack"><Field label="Título"><input className="input" value={d.title} onChange={(e) => set({ title: e.target.value })} /></Field><Field label="Descripción"><Grow className="input" value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field><Field label="Categoría"><Select value={d.category!} options={PIN_CATEGORY} onChange={(category) => set({ category })} /></Field><Field label="Tablero"><Select value={d.board_id ?? ''} options={boardOptions(boards)} onChange={(v) => set({ board_id: v || null })} /></Field><Field label="De dónde viene (enlace)"><input className="input" inputMode="url" value={d.source_url} onChange={(e) => set({ source_url: e.target.value })} /></Field>{link && <a href={link} target="_blank" rel="noopener noreferrer">Abrir la fuente</a>}</div></div>
    <Foot isNew={false} ok create={() => {}} onDelete={() => confirmLeaf('¿Eliminar esta imagen?', 'Se borrará de tu galería para siempre.', 'Eliminar imagen', () => { closeLeaf(); remove('pins', p.id); erase([p.path, p.thumb_path]) })} /></LeafForm>
}
const openPin = (p: Pin) => openLeaf(p.title || 'Imagen', <PinLeaf p={p} />, { wide: true })
const PinStart = ({ onPick }: { onPick: (f: FileList | null) => void }) => <div className="leaf-body"><label className="drop"><UploadSimpleIcon size={30} /><b>Elegir imágenes</b><span className="muted small">Puedes seleccionar varias</span><input type="file" accept="image/*" multiple className="sr" onChange={(e) => onPick(e.target.files)} /></label></div>
function PinUpload({ list, board, category }: { list: File[]; board: string | null; category: PinCategory }) {
  const boards = useTable('boards'), one = list.length === 1
  const [d, setD] = useState({ title: '', description: '', category, board: board ?? '' }), [n, setN] = useState(0)
  const urls = useMemo(() => list.map((f) => URL.createObjectURL(f)), [list])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])
  const run = async () => {
    let bad = 0
    for (const f of list) { try { if (f.size > MAX_FILE) throw new Error('grande'); const u = await upload(f, 'inspiracion', 1800); add('pins', { path: u.path, thumb_path: u.thumb_path, width: u.width, height: u.height, category: d.category, board_id: d.board || null, title: one ? d.title.trim() : '', description: d.description.trim() }) } catch (e) { console.error(e); bad++ } setN((x) => x + 1) }
    closeLeaf()
    if (bad) toast.error(bad === 1 ? 'Una imagen no se pudo subir' : `${bad} imágenes no se pudieron subir`, { description: 'Revisa tu conexión y que pesen menos de 50 MB.' }); else toast(one ? 'Imagen guardada' : `${list.length} imágenes guardadas`)
  }
  return <><div className="leaf-body pin-leaf"><div className={one ? '' : 'previews'}>{urls.slice(0, 12).map((u) => <img key={u} src={u} alt="" />)}</div>
    <div className="stack">{one && <Field label="Título"><input className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Opcional" /></Field>}<Field label="Categoría"><Select value={d.category} options={PIN_CATEGORY} onChange={(c) => setD({ ...d, category: c })} /></Field><Field label="Tablero"><Select value={d.board} options={boardOptions(boards)} onChange={(b) => setD({ ...d, board: b })} /></Field><Field label="Descripción"><Grow className="input" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} placeholder="¿Qué te gustó?" /></Field>{n > 0 && <Ribbon label="Subiendo" value={(n / list.length) * 100} />}</div></div>
    <div className="leaf-foot"><button className="btn quiet" onClick={closeLeaf}>Cancelar</button><BusyButton run={run}>Guardar</BusyButton></div></>
}
function BoardForm({ row, onGone }: { row: Board | null; onGone?: () => void }) {
  const { d, set, ok, isNew, create } = useDraft('boards', row, {}, (x) => !!x.name?.trim())
  return <LeafForm onEnter={() => (isNew ? create() : closeLeaf())}><div className="leaf-body"><input className="input title" data-autofocus aria-label="Nombre del tablero" placeholder="Nombre del tablero" maxLength={80} value={d.name ?? ''} onChange={(e) => set({ name: e.target.value })} /><Field label="Descripción"><Grow className="input" value={d.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></Field></div>
    <Foot {...{ isNew, ok, create }} label="Crear tablero" onDelete={() => confirmLeaf('¿Eliminar este tablero?', 'Sus imágenes se conservan en la galería.', 'Eliminar tablero', () => { closeLeaf(); onGone?.(); remove('boards', row!.id) })} /></LeafForm>
}
