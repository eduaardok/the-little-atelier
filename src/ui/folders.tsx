import { Fragment, useState } from 'react'
import { toast } from 'sonner'
import { CheckIcon, FolderIcon, FolderPlusIcon, GraduationCapIcon, NotePencilIcon } from '@phosphor-icons/react'
import { add, getState, remove, update, useTable } from '../lib/db'
import type { Note, NoteFolder } from '../lib/types'
import { flat, folderAt, foldersIn, noteAt, notesIn, pathOf, treeOf, type Place } from '../lib/folders'
import { COLORS } from '../lib/labels'
import { Field, LeafForm } from './kit'
import { closeLeaf, openLeaf } from './sheet'

/** Camino de un lugar, como texto: «Taller / Unidad 1». */
export function usePlaceName() {
  const folders = useTable('note_folders'), subjects = useTable('subjects')
  return (p: Place, empty = 'Personal') => {
    if (!p.startsWith('f:')) return p.startsWith('s:') ? subjects.find((s) => s.id === p.slice(2))?.name ?? empty : empty
    const path = pathOf(folders, p.slice(2)), s = subjects.find((x) => x.id === path[0]?.subject_id)
    return [s?.name, ...path.map((f) => f.name)].filter(Boolean).join(' / ')
  }
}
/** Mueve una nota sin cambiar su fecha de edición. */
export const moveNote = (n: Note, to: Place) => update('notes', n.id, { ...noteAt(getState().data.note_folders, to), updated_at: n.updated_at })
/** Mueve una carpeta con todo lo que tiene adentro. */
function moveFolder(f: NoteFolder, to: Place) {
  update('note_folders', f.id, folderAt(to))
  const { notes, note_folders } = getState().data, inside = treeOf(note_folders, f.id)
  for (const n of notes) if (n.folder_id && inside.has(n.folder_id)) { const { subject_id } = noteAt(note_folders, `f:${n.folder_id}`); if (n.subject_id !== subject_id) update('notes', n.id, { subject_id, updated_at: n.updated_at }) }
}
/** Borra la carpeta. Sus notas y subcarpetas suben un nivel: nunca se pierde una nota. */
function dropFolder(f: NoteFolder, then?: (up: Place) => void) {
  const { notes, note_folders } = getState().data, up: Place = f.parent_id ? `f:${f.parent_id}` : f.subject_id ? `s:${f.subject_id}` : ''
  const kids = note_folders.filter((x) => x.parent_id === f.id), mine = notes.filter((n) => n.folder_id === f.id)
  for (const k of kids) update('note_folders', k.id, folderAt(up))
  for (const n of mine) update('notes', n.id, { folder_id: f.parent_id, updated_at: n.updated_at })
  then?.(up)
  remove('note_folders', f.id)
  toast('Carpeta eliminada', { description: kids.length || mine.length ? 'Lo que tenía quedó un nivel más arriba.' : undefined, action: { label: 'Deshacer', onClick: () => {
    add('note_folders', f)
    for (const k of kids) update('note_folders', k.id, folderAt(`f:${f.id}`))
    for (const n of mine) update('notes', n.id, { folder_id: f.id, updated_at: n.updated_at })
  } } })
}

/** Lista de todos los lugares, con las carpetas anidadas. */
function Places({ value, onPick, skip, root, personal }: { value: Place; onPick: (p: Place) => void; skip?: Set<string>; root?: string; personal?: string }) {
  const folders = useTable('note_folders'), subjects = useTable('subjects').filter((s) => !s.archived || value === `s:${s.id}`)
  const Row = ({ p, name, level = 0, color, kind }: { p: Place; name: string; level?: number; color?: string; kind: 'nota' | 'materia' | 'carpeta' }) => <li><button type="button" className="place" aria-pressed={p === value} data-c={color} style={{ paddingLeft: 12 + Math.min(level, 7) * 20 }} onClick={() => onPick(p)}>
    {kind === 'carpeta' ? <FolderIcon weight="fill" /> : kind === 'materia' ? <GraduationCapIcon /> : <NotePencilIcon />}<span className="grow">{name}</span>{p === value && <CheckIcon size={18} weight="bold" />}</button></li>
  const tree = (at: Place, level: number) => flat(folders, at, skip, level).map(({ f, level: l }) => <Row key={f.id} p={`f:${f.id}`} name={f.name} level={l} color={f.color} kind="carpeta" />)
  return <ul className="places">
    {root && <Row p="" name={root} kind="nota" />}{personal && <Row p="personal" name={personal} kind="nota" />}
    {tree('', root ? 1 : 0)}
    {subjects.map((s) => <Fragment key={s.id}><Row p={`s:${s.id}`} name={s.name} color={s.color} kind="materia" />{tree(`s:${s.id}`, 1)}</Fragment>)}
  </ul>
}

function FolderForm({ row, at, then, gone }: { row: NoteFolder | null; at: Place; then?: (id: string) => void; gone?: (up: Place) => void }) {
  const [name, setName] = useState(row?.name ?? ''), [color, setColor] = useState(row?.color ?? 'vino'), [to, setTo] = useState<Place>(at), [pick, setPick] = useState(false)
  const where = usePlaceName(), all = useTable('note_folders'), ok = !!name.trim()
  const save = () => {
    if (!ok) return
    const d = { name: name.trim(), color }
    closeLeaf()
    if (!row) { const f = add('note_folders', { ...d, ...folderAt(to) }); return then?.(f.id) }
    if (row.name !== d.name || row.color !== color) update('note_folders', row.id, d)
    if (to !== at) moveFolder(row, to)
  }
  return <LeafForm onEnter={save}><div className="leaf-body">
    <Field label="Nombre"><input className="input" data-autofocus maxLength={80} placeholder="Ej. Unidad 1" value={name} onChange={(e) => setName(e.target.value)} /></Field>
    <div className="field"><span>Color</span><div className="swatches" role="group" aria-label="Color">{COLORS.map(([k, t]) => <button type="button" key={k} data-c={k} aria-pressed={color === k} aria-label={t} title={t} onClick={() => setColor(k)} />)}</div></div>
    <div className="field"><span>Dentro de</span><button type="button" className="input place-in" aria-expanded={pick} onClick={() => setPick(!pick)}><span className="grow clip">{where(to, 'Mis notas')}</span><span className="small">{pick ? 'Cerrar' : 'Cambiar'}</span></button>
      {pick && <Places value={to} root="Mis notas, sin materia" skip={row ? treeOf(all, row.id) : undefined} onPick={(p) => { setTo(p); setPick(false) }} />}</div>
  </div>
  <div className="leaf-foot">{row ? <button type="button" className="btn danger" onClick={() => { closeLeaf(); dropFolder(row, gone) }}>Eliminar</button> : <button type="button" className="btn quiet" onClick={closeLeaf}>Cancelar</button>}<button className="btn main" disabled={!ok}>{row ? 'Guardar' : 'Crear carpeta'}</button></div></LeafForm>
}
export const newFolder = (at: Place, then?: (id: string) => void) => openLeaf('Nueva carpeta', <FolderForm row={null} at={at === 'personal' ? '' : at} then={then} />)
export const editFolder = (f: NoteFolder, gone: (up: Place) => void) => openLeaf('Editar carpeta', <FolderForm row={f} gone={gone} at={f.parent_id ? `f:${f.parent_id}` : f.subject_id ? `s:${f.subject_id}` : ''} />)

function MoveNote({ n, at }: { n: Note; at: Place }) {
  const go = (p: Place) => { closeLeaf(); if (p !== at) moveNote(n, p) }
  return <><div className="leaf-body"><Places value={at} personal="Personal, sin carpeta" onPick={go} /></div>
    <div className="leaf-foot"><button className="btn quiet" onClick={closeLeaf}>Cancelar</button><button className="btn" onClick={() => newFolder(at, (id) => { closeLeaf(); moveNote(n, `f:${id}`) })}><FolderPlusIcon size={18} />Nueva carpeta</button></div></>
}
export const openMove = (n: Note, at: Place) => openLeaf('¿Dónde va esta nota?', <MoveNote n={n} at={at} />)

/** Las materias y carpetas que se abren desde un lugar. */
export function Tiles({ place, onOpen }: { place: Place; onOpen: (p: Place) => void }) {
  const folders = useTable('note_folders'), notes = useTable('notes'), subjects = useTable('subjects'), [over, setOver] = useState('')
  const count = (p: Place) => notesIn(notes, folders, p, true).length
  const loose = count('personal')
  const list: { p: Place; name: string; color?: string; subject?: boolean; n: number }[] = [
    ...(place ? [] : subjects.map((s) => ({ p: `s:${s.id}` as Place, name: s.name, color: s.color, subject: true, n: count(`s:${s.id}`), off: s.archived })).filter((s) => !s.off || s.n)),
    ...foldersIn(folders, place).map((f) => ({ p: `f:${f.id}` as Place, name: f.name, color: f.color, n: count(`f:${f.id}`) })),
    ...(!place && loose ? [{ p: 'personal' as Place, name: 'Personales', n: loose }] : []),
  ]
  if (!list.length) return null
  return <ul className="tiles" aria-label={place ? 'Subcarpetas' : 'Materias y carpetas'}>{list.map((t) => <li key={t.p}><button className="tile" data-c={t.color} data-over={over === t.p || undefined} onClick={() => onOpen(t.p)}
    onDragOver={(e) => { if (e.dataTransfer.types.includes('text/nota')) { e.preventDefault(); setOver(t.p) } }} onDragLeave={() => setOver('')}
    onDrop={(e) => { e.preventDefault(); setOver(''); const n = getState().data.notes.find((x) => x.id === e.dataTransfer.getData('text/nota')); if (n) moveNote(n, t.p) }}>
    {t.subject ? <GraduationCapIcon size={19} /> : t.p === 'personal' ? <NotePencilIcon size={19} /> : <FolderIcon size={19} weight="fill" />}<span className="grow"><b>{t.name}</b><small>{t.n === 1 ? '1 nota' : `${t.n} notas`}</small></span></button></li>)}</ul>
}
