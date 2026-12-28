import { useEffect, useState } from 'react'
import { BUCKET, supabase } from './supabase'
import { getState, remove } from './db'

export const MAX_FILE = 50 * 1024 * 1024
export interface Uploaded { path: string; thumb_path: string | null; width: number | null; height: number | null; mime: string; size: number }

async function shrink(bmp: ImageBitmap, max: number, quality: number) {
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k))
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', quality))
  return { blob, width: c.width, height: c.height }
}
const put = async (path: string, body: Blob, type: string) => {
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: type || 'application/octet-stream', cacheControl: '31536000' })
  if (error) throw error
}
/** Sube un archivo. Las fotos se optimizan (y llevan miniatura) para cuidar el espacio. */
export async function upload(file: File, folder: string, max = 2200): Promise<Uploaded> {
  if (file.size > MAX_FILE) throw new Error('grande')
  const uid = getState().profile!.id
  const base = `${uid}/${folder}/${crypto.randomUUID()}`
  if (/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(file.type)) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null)
    if (bmp) {
      const [big, small] = [await shrink(bmp, max, 0.86), await shrink(bmp, 640, 0.8)]
      bmp.close()
      if (big.blob && small.blob) {
        const keep = big.blob.size >= file.size
        const main = keep ? file : big.blob
        const path = `${base}.${keep ? file.type.split('/')[1] : big.blob.type.split('/')[1]}`
        const thumb = `${base}_m.${small.blob.type.split('/')[1]}`
        await Promise.all([put(path, main, main.type), put(thumb, small.blob, small.blob.type)])
        return { path, thumb_path: thumb, width: big.width, height: big.height, mime: main.type, size: main.size }
      }
    }
  }
  const ext = /\.([a-z0-9]{1,8})$/i.exec(file.name)?.[1]?.toLowerCase() ?? 'bin'
  await put(`${base}.${ext}`, file, file.type)
  return { path: `${base}.${ext}`, thumb_path: null, width: null, height: null, mime: file.type, size: file.size }
}
export const erase = (paths: (string | null)[]) => {
  const list = paths.filter((p): p is string => !!p)
  if (list.length) void supabase.storage.from(BUCKET).remove(list).then(({ error }) => error && console.error(error))
}
export function deleteSubject(id: string) {
  const files = getState().data.files.filter((f) => f.subject_id === id)
  remove('subjects', id)
  erase(files.flatMap((f) => [f.path, f.thumb_path]))
}

// ───── Enlaces firmados: los archivos son privados y cada enlace caduca ─────
const HOURS = 24
const cache = new Map<string, { url: string; until: number }>()
let wanted = new Map<string, ((u: string | null) => void)[]>()
export const forgetUrls = () => cache.clear()
export function signed(path: string): Promise<string | null> {
  const hit = cache.get(path)
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.url)
  return new Promise((done) => {
    if (!wanted.size) queueMicrotask(async () => {
      const batch = wanted; wanted = new Map()
      const { data } = await supabase.storage.from(BUCKET).createSignedUrls([...batch.keys()], HOURS * 3600).catch(() => ({ data: null }))
      for (const [p, fs] of batch) {
        const url = data?.find((d) => d.path === p)?.signedUrl ?? null
        if (url) cache.set(p, { url, until: Date.now() + (HOURS - 1) * 36e5 })
        fs.forEach((f) => f(url))
      }
    })
    wanted.set(path, [...(wanted.get(path) ?? []), done])
  })
}
export function useSigned(path: string | null) {
  const [url, setUrl] = useState<string | null>(() => (path && cache.get(path)?.url) || null)
  useEffect(() => { let on = true; if (path) void signed(path).then((u) => on && setUrl(u)); else setUrl(null); return () => { on = false } }, [path])
  return url
}
export async function openFile(path: string, name: string) {
  // La pestaña se abre dentro del toque; si no, el navegador la bloquea.
  const w = window.open('', '_blank')
  const url = await signed(path)
  if (!url) { w?.close(); return false }
  if (w) { w.opener = null; w.location.href = url } else { const a = document.createElement('a'); a.href = url; a.download = name; a.click() }
  return true
}
