import { describe, expect, it } from 'vitest'
import { flat, folderAt, foldersIn, noteAt, notesIn, pathOf, placeOf, subjectOf, treeOf } from './folders'
import type { Note, NoteFolder } from './types'

const f = (id: string, parent_id: string | null = null, subject_id: string | null = null, name = id): NoteFolder => ({ id, name, color: 'vino', parent_id, subject_id, created_at: '' })
const n = (id: string, folder_id: string | null = null, subject_id: string | null = null) => ({ id, folder_id, subject_id }) as Note
// Taller › Unidad 2, Unidad 10 › Semana 1 › Lunes; y «Viajes», sin materia.
const all = [f('u10', null, 'taller', 'Unidad 10'), f('u2', null, 'taller', 'Unidad 2'), f('sem', 'u10', null, 'Semana 1'), f('lun', 'sem', null, 'Lunes'), f('via', null, null, 'Viajes')]
const notes = [n('a'), n('b', null, 'taller'), n('c', 'u10', 'taller'), n('d', 'lun', 'taller'), n('e', 'via'), n('g', null, 'historia')]
const ids = (l: { id: string }[]) => l.map((x) => x.id)

describe('carpetas de notas', () => {
  it('ordena por nombre y entiende los números', () => { expect(ids(foldersIn(all, 's:taller'))).toEqual(['u2', 'u10']); expect(ids(foldersIn(all, ''))).toEqual(['via']); expect(ids(foldersIn(all, 'f:u10'))).toEqual(['sem']); expect(foldersIn(all, 'personal')).toEqual([]) })
  it('sigue el camino completo y hereda la materia', () => { expect(ids(pathOf(all, 'lun'))).toEqual(['u10', 'sem', 'lun']); expect(subjectOf(all, 'lun')).toBe('taller'); expect(subjectOf(all, 'via')).toBe(null); expect(pathOf(all, null)).toEqual([]) })
  it('muestra las notas propias del lugar, y al buscar también las de adentro', () => {
    expect(ids(notesIn(notes, all, 's:taller'))).toEqual(['b']); expect(ids(notesIn(notes, all, 's:taller', true))).toEqual(['b', 'c', 'd'])
    expect(ids(notesIn(notes, all, 'f:u10'))).toEqual(['c']); expect(ids(notesIn(notes, all, 'f:u10', true))).toEqual(['c', 'd'])
    expect(ids(notesIn(notes, all, 'personal'))).toEqual(['a']); expect(notesIn(notes, all, '')).toHaveLength(6)
  })
  it('una nota de antes, o cuya carpeta ya no existe, sigue en su materia', () => { expect(placeOf(n('x', undefined as unknown as null, 'taller'), all)).toBe('s:taller'); expect(placeOf(n('x', 'borrada', 'taller'), all)).toBe('s:taller'); expect(placeOf(n('x', 'borrada'), all)).toBe('personal') })
  it('una carpeta sin la de arriba aparece en el inicio', () => { expect(ids(foldersIn([f('sola', 'borrada')], ''))).toEqual(['sola']) })
  it('calcula a dónde va una nota o una carpeta', () => { expect(noteAt(all, 'f:lun')).toEqual({ folder_id: 'lun', subject_id: 'taller' }); expect(noteAt(all, 's:x')).toEqual({ folder_id: null, subject_id: 'x' }); expect(noteAt(all, 'personal')).toEqual({ folder_id: null, subject_id: null }); expect(folderAt('f:u2')).toEqual({ parent_id: 'u2', subject_id: null }); expect(folderAt('')).toEqual({ parent_id: null, subject_id: null }) })
  it('da el árbol con sus niveles y puede dejar una rama fuera', () => { expect(flat(all, 's:taller').map((x) => [x.f.id, x.level])).toEqual([['u2', 0], ['u10', 0], ['sem', 1], ['lun', 2]]); expect(flat(all, 's:taller', treeOf(all, 'u10')).map((x) => x.f.id)).toEqual(['u2']) })
  it('no se queda dando vueltas si dos carpetas se contienen entre sí', () => { const loop = [f('p', 'q'), f('q', 'p')]; expect(pathOf(loop, 'p')).toHaveLength(2); expect(treeOf(loop, 'p').size).toBe(2); expect(flat(loop, '')).toEqual([]) })
})
