import type { ImageBlock, Mark, Note, NoteBlock, TextBlock } from './types'

/** Contenido de una nota: párrafos con resaltado e imágenes. Nunca se guarda HTML. */
export const PENS = [['rosa', 'Rosa'], ['amarillo', 'Amarillo'], ['verde', 'Verde'], ['lila', 'Lila']] as const
export type Pen = (typeof PENS)[number][0]
export const isPen = (c: unknown): c is Pen => PENS.some(([k]) => k === c)
export const isImage = (b: NoteBlock): b is ImageBlock => b.t === 'i'
const isText = (b: NoteBlock): b is TextBlock => b.t === 'p'
export const images = (doc: NoteBlock[]) => doc.filter(isImage)
export const textOf = (doc: NoteBlock[]) => doc.filter(isText).map((b) => b.x).join('\n')

/** Bloques de una nota. Las de antes solo tienen texto: cada línea es un párrafo. */
export function docOf(n: Pick<Note, 'body' | 'doc'>): NoteBlock[] {
  const doc = Array.isArray(n.doc) ? n.doc : [], lines = () => n.body.split('\n')
  if (!doc.length) return lines().map((x) => ({ t: 'p', x }))
  if (textOf(doc) === n.body) return doc
  // El texto cambió desde una versión anterior de la app: manda ese texto, sin perder resaltado ni imágenes.
  const old = doc.filter(isText)
  return [...lines().map((x): NoteBlock => { const i = x ? old.findIndex((b) => b.x === x) : -1; return i < 0 ? { t: 'p', x } : old.splice(i, 1)[0] }), ...images(doc)]
}

/** Compara dos contenidos. La base devuelve los campos en otro orden, así que no basta con comparar el texto del JSON. */
export const sameDoc = (a: NoteBlock[], b: NoteBlock[]) => {
  const flat = (d: NoteBlock[]) => JSON.stringify(d.map((x) => (isImage(x) ? [x.id, x.path, x.thumb, x.ratio, x.w, x.side, x.frame] : [x.x, x.k ?? '', x.m ?? []])))
  return a === b || flat(a) === flat(b)
}
/** Ordena, recorta espacios de los extremos y une los tramos seguidos del mismo color. */
export function tidy(x: string, marks: Mark[]): Mark[] {
  const out: Mark[] = []
  for (let [s, e, c] of [...marks].sort((a, b) => a[0] - b[0])) {
    s = Math.max(0, s); e = Math.min(x.length, e)
    while (s < e && /\s/.test(x[s])) s++
    while (e > s && /\s/.test(x[e - 1])) e--
    if (e <= s) continue
    const last = out.at(-1)
    if (last && last[2] === c && !x.slice(last[1], s).trim()) last[1] = Math.max(last[1], e)
    else out.push([s, e, c])
  }
  return out
}
export type Spot = [block: number, offset: number]
/** Resalta (o borra, sin color) desde un punto hasta otro, aunque abarque varios párrafos. */
export function paint(doc: NoteBlock[], from: Spot, to: Spot, color: Pen | null): NoteBlock[] {
  const [a, z] = from[0] < to[0] || (from[0] === to[0] && from[1] <= to[1]) ? [from, to] : [to, from]
  return doc.map((b, i) => {
    if (!isText(b) || i < a[0] || i > z[0]) return b
    const s = i === a[0] ? a[1] : 0, e = i === z[0] ? z[1] : b.x.length
    if (e <= s) return b
    const rest = (b.m ?? []).flatMap(([p, q, c]): Mark[] => (q <= s || p >= e ? [[p, q, c]] : [[p, Math.min(q, s), c], [Math.max(p, e), q, c]])).filter(([p, q]) => q > p)
    const m = tidy(b.x, color ? [...rest, [s, e, color]] : rest)
    const { m: _, ...plain } = b
    return m.length ? { ...plain, m } : plain
  })
}
/** Sube o baja un bloque una posición. */
export function shift(doc: NoteBlock[], id: string, by: -1 | 1): NoteBlock[] {
  const i = doc.findIndex((b) => isImage(b) && b.id === id), j = i + by
  if (i < 0 || j < 0 || j >= doc.length) return doc
  const out = [...doc]; [out[i], out[j]] = [out[j], out[i]]
  return out
}
