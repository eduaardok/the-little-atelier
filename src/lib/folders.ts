import type { Note, NoteFolder } from './types'

/** Un lugar de My Notes: todas ('' = inicio), las personales, una materia (s:…) o una carpeta (f:…). */
export type Place = '' | 'personal' | `s:${string}` | `f:${string}`
const byName = (a: NoteFolder, b: NoteFolder) => a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' })
const find = (all: NoteFolder[], id: string | null | undefined) => (id ? all.find((f) => f.id === id) : undefined)
/** La carpeta que la contiene. Si ya no existe, queda en el primer nivel. */
const up = (all: NoteFolder[], f: NoteFolder) => find(all, f.parent_id)

/** Desde el primer nivel hasta la carpeta. */
export function pathOf(all: NoteFolder[], id: string | null | undefined): NoteFolder[] {
  const out: NoteFolder[] = []
  for (let f = find(all, id); f && !out.includes(f); f = up(all, f)) out.unshift(f)
  return out
}
export const subjectOf = (all: NoteFolder[], id: string | null | undefined) => pathOf(all, id)[0]?.subject_id ?? null
/** Las carpetas que se ven al abrir un lugar. */
export function foldersIn(all: NoteFolder[], place: Place): NoteFolder[] {
  if (place === 'personal') return []
  const id = place.startsWith('f:') ? place.slice(2) : null, subject = place.startsWith('s:') ? place.slice(2) : null
  return all.filter((f) => { const p = up(all, f); return id ? p?.id === id : !p && f.subject_id === subject }).sort(byName)
}
/** La carpeta y todo lo que tiene adentro. */
export function treeOf(all: NoteFolder[], id: string): Set<string> {
  const out = new Set([id])
  for (let n = 0; n !== out.size;) { n = out.size; for (const f of all) if (f.parent_id && out.has(f.parent_id)) out.add(f.id) }
  return out
}
export function placeOf(n: Pick<Note, 'folder_id' | 'subject_id'>, all: NoteFolder[]): Place {
  return find(all, n.folder_id) ? `f:${n.folder_id!}` : n.subject_id ? `s:${n.subject_id}` : 'personal'
}
/** Notas de un lugar. `deep` incluye las de sus subcarpetas; el inicio siempre las muestra todas. */
export function notesIn(notes: Note[], all: NoteFolder[], place: Place, deep = false): Note[] {
  if (!place) return notes
  if (place.startsWith('f:') && deep) { const t = treeOf(all, place.slice(2)); return notes.filter((n) => n.folder_id && t.has(n.folder_id)) }
  if (place.startsWith('s:') && deep) return notes.filter((n) => { const p = placeOf(n, all); return p === place || (p.startsWith('f:') && subjectOf(all, n.folder_id) === place.slice(2)) })
  return notes.filter((n) => placeOf(n, all) === place)
}
/** Campos de una nota para quedar en un lugar. */
export const noteAt = (all: NoteFolder[], place: Place): Pick<Note, 'folder_id' | 'subject_id'> =>
  place.startsWith('f:') ? { folder_id: place.slice(2), subject_id: subjectOf(all, place.slice(2)) } : { folder_id: null, subject_id: place.startsWith('s:') ? place.slice(2) : null }
/** Campos de una carpeta para quedar dentro de un lugar. */
export const folderAt = (place: Place): Pick<NoteFolder, 'parent_id' | 'subject_id'> =>
  ({ parent_id: place.startsWith('f:') ? place.slice(2) : null, subject_id: place.startsWith('s:') ? place.slice(2) : null })
/** Todo el árbol bajo un lugar, en orden y con su nivel. */
export function flat(all: NoteFolder[], place: Place, skip?: Set<string>, level = 0): { f: NoteFolder; level: number }[] {
  return foldersIn(all, place).filter((f) => !skip?.has(f.id)).flatMap((f) => [{ f, level }, ...flat(all, `f:${f.id}`, skip, level + 1)])
}
