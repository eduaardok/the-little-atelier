import { describe, expect, it } from 'vitest'
import { host, ideasFor, webUrl } from './ideas'
import type { Detail } from './types'
import type { Special } from './special'

const d = (id: string, kind: Detail['kind'], title: string, done = false): Detail => ({ id, kind, title, note: '', done, created_at: '' })
const s = (days: number, own = false): Special => ({ key: 'k', id: 'an', date: '', days, title: 'Aniversario', birthday: false, own, turns: null })
const all = [d('1', 'gusto', 'Chocolate con almendras'), d('2', 'regalo', 'Acuarelas'), d('3', 'talla', 'Anillo 6'), d('4', 'lugar', 'El café de la terraza')]

describe('ideas para hoy', () => {
  it('sin nada anotado no inventa', () => { expect(ideasFor([], [], '2026-12-31')).toEqual([]); expect(ideasFor([d('3', 'talla', 'Anillo 6')], [], '2026-12-31')).toEqual([]) })
  it('usa un regalo anotado cuando se acerca una fecha', () => { const [a] = ideasFor(all, [s(10)], '2026-12-31'); expect(a.text).toBe('Prepara el regalo: acuarelas'); expect(a.why).toBe('Faltan 10 días: aniversario.') })
  it('no habla de fechas lejanas ni del cumpleaños de él', () => { expect(ideasFor(all, [s(22)], '2026-12-31')).toHaveLength(1); expect(ideasFor(all, [s(5, true)], '2026-12-31')).toHaveLength(1) })
  it('pide pensar en algo si no hay regalos pendientes', () => { expect(ideasFor([d('2', 'regalo', 'Acuarelas', true)], [s(10)], '2026-12-31')[0].text).toBe('Piensa en un detalle: aniversario') })
  it('es la misma idea todo el día y cambia al siguiente', () => { const a = ideasFor(all, [], '2026-12-30')[0], b = ideasFor(all, [], '2026-12-31')[0]; expect(ideasFor(all, [], '2026-12-30')[0]).toEqual(a); expect(a.id).not.toBe(b.id) })
  it('nunca da más de dos', () => { expect(ideasFor(all, [s(0), s(3)], '2026-12-31')).toHaveLength(2) })
})
describe('enlaces', () => {
  it('completa la dirección', () => { expect(webUrl('youtube.com/watch?v=1')).toBe('https://youtube.com/watch?v=1'); expect(webUrl(' http://a.com ')).toBe('http://a.com/'); expect(webUrl('a.com:8080/x')).toBe('https://a.com:8080/x') })
  it('rechaza lo que no es una página', () => { for (const x of ['javascript:alert(1)', 'data:text/html,x', 'file:///c:/x', 'hola', 'dos palabras.com', '']) expect(webUrl(x)).toBe(null) })
  it('muestra el sitio', () => { expect(host('https://www.figma.com/file/1')).toBe('figma.com') })
})
