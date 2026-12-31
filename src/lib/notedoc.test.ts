import { describe, expect, it } from 'vitest'
import { docOf, paint, sameDoc, shift, textOf } from './notedoc'
import { DEF, lookOf, sameLook, SETS } from './notelook'
import type { ImageBlock, NoteBlock } from './types'

const p = (x: string, m?: [number, number, string][]): NoteBlock => (m ? { t: 'p', x, m } : { t: 'p', x })
const img: ImageBlock = { t: 'i', id: 'a', path: 'u/notas/a.webp', thumb: null, ratio: 0.75, w: 50, side: 'c', frame: 'cinta' }

describe('contenido de las notas', () => {
  it('una nota de antes conserva todo su texto, línea por línea', () => {
    const body = 'Uno\n\n  dos  \ntres'
    expect(docOf({ body, doc: null })).toEqual([p('Uno'), p(''), p('  dos  '), p('tres')]); expect(textOf(docOf({ body, doc: null }))).toBe(body)
    expect(docOf({ body: '' })).toEqual([p('')]); expect(docOf({ body: 'x', doc: [] })).toEqual([p('x')])
  })
  it('usa los bloques cuando coinciden con el texto', () => { const doc = [p('Hola', [[0, 4, 'rosa']]), img, p('')]; expect(docOf({ body: 'Hola\n', doc })).toBe(doc); expect(docOf({ body: '', doc: [img] })).toEqual([img]) })
  it('si el texto se editó en una versión anterior, manda ese texto y no pierde imágenes ni resaltado', () => {
    const doc = [p('Hola', [[0, 4, 'rosa']]), img, p('fin')]
    expect(docOf({ body: 'Nuevo\nHola', doc })).toEqual([p('Nuevo'), p('Hola', [[0, 4, 'rosa']]), img])
  })
  it('resalta una parte, cambia el color y borra', () => {
    const a = paint([p('Corte por el patio')], [0, 0], [0, 12], 'rosa'); expect(a).toEqual([p('Corte por el patio', [[0, 12, 'rosa']])])
    expect(paint(a, [0, 6], [0, 9], 'verde')).toEqual([p('Corte por el patio', [[0, 5, 'rosa'], [6, 9, 'verde'], [10, 12, 'rosa']])])
    expect(paint(a, [0, 0], [0, 5], null)).toEqual([p('Corte por el patio', [[6, 12, 'rosa']])]); expect(paint(a, [0, 0], [0, 18], null)).toEqual([p('Corte por el patio')])
  })
  it('une tramos seguidos del mismo color y deja fuera los espacios', () => {
    expect(paint([p('uno dos', [[0, 3, 'lila']])], [0, 4], [0, 7], 'lila')).toEqual([p('uno dos', [[0, 7, 'lila']])]); expect(paint([p('uno dos')], [0, 3], [0, 4], 'lila')).toEqual([p('uno dos')])
  })
  it('resalta varios párrafos, en cualquier dirección, y salta las imágenes', () => {
    const doc = [p('uno'), img, p('dos'), p('tres')], out = [p('uno', [[1, 3, 'rosa']]), img, p('dos', [[0, 3, 'rosa']]), p('tres', [[0, 2, 'rosa']])]
    expect(paint(doc, [0, 1], [3, 2], 'rosa')).toEqual(out); expect(paint(doc, [3, 2], [0, 1], 'rosa')).toEqual(out); expect(doc[0]).toEqual(p('uno'))
  })
  it('reconoce el mismo contenido aunque la base cambie el orden de los campos', () => {
    const back = [{ m: [[0, 4, 'rosa']], t: 'p', x: 'Hola' }, { w: 50, id: 'a', t: 'i', side: 'c', path: img.path, frame: 'cinta', ratio: 0.75, thumb: null }] as NoteBlock[]
    expect(sameDoc([p('Hola', [[0, 4, 'rosa']]), img], back)).toBe(true); expect(sameDoc([p('Hola'), img], back)).toBe(false); expect(sameDoc([p('Hola', [[0, 4, 'rosa']]), { ...img, w: 60 }], back)).toBe(false)
  })
  it('mueve una imagen sin salirse de la nota', () => { const d = [img, p('a')]; expect(shift(d, 'a', 1)).toEqual([p('a'), img]); expect(shift(d, 'a', -1)).toBe(d); expect(shift(d, 'z', 1)).toBe(d) })
})
describe('diseño de la hoja', () => {
  it('sin diseño o con valores desconocidos usa la hoja sencilla', () => { expect(lookOf(undefined)).toEqual(DEF); expect(lookOf({ tint: 'nada', edge: 'toString' as string, paper: 'puntos' })).toEqual({ ...DEF, paper: 'puntos' }) })
  it('cada conjunto listo es válido y distinto', () => { const all = Object.values(SETS); all.forEach((s) => expect(lookOf(s)).toEqual(s)); expect(new Set(all.map((s) => JSON.stringify(s))).size).toBe(all.length); expect(sameLook(SETS.Taller, { ...SETS.Taller })).toBe(true) })
})
