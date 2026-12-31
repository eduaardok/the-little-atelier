import type { CSSProperties } from 'react'
import type { NoteLook } from './types'

/**
 * Diseño de las hojas de My Notes. Todo se dibuja aquí como SVG y se pinta con los colores
 * elegidos, así cualquier combinación comparte la misma paleta y nunca se ve mezclada.
 */
type Tone = [name: string, paper: string, rule: string, doodle: string, soft: string, deep: string]
export const TINTS: Record<string, Tone> = {marfil:['Marfil','#fffdfa','#f0dfd8','#efd3cd','#d79ba0','#8e2f48'],rosa:['Rosa','#fdf1f0','#f1d3d2','#eec4c5','#cf8590','#8e2f48'],lavanda:['Lavanda','#f7f3fc','#e2d7f0','#d9cbeb','#a58cc7','#5f4585'],salvia:['Salvia','#f5f8f0','#dbe4cf','#cbd8ba','#8fa677','#4d6239'],cielo:['Cielo','#f2f7fb','#d3e1ec','#c1d5e5','#7fa3c0','#345a78'],durazno:['Durazno','#fef4ec','#f6dfcd','#f3d3bb','#dda07a','#93502c'],vainilla:['Vainilla','#fefaea','#efe5bf','#eadca8','#cfb35f','#755b15']}
export const HUES: Record<string, string> = { rosa: 'Rosa', lavanda: 'Lila', salvia: 'Verde', cielo: 'Azul', durazno: 'Terracota', vainilla: 'Mostaza' }

/* ── Dibujos a línea, en una caja de 48 × 48 ── */
const PET='M0-3C-8-7-9.5-17-4.5-21-2.5-22.5-1-21 0-19.5 1-21 2.5-22.5 4.5-21 9.5-17 8-7 0-3Z'
const five=(x='')=>[0,72,144,216,288].map(a=>`<path ${x} transform="rotate(${a})" d="${PET}"/>`).join('')
export const ICONS: Record<string, string> = {flor:`<g transform="translate(24 24)">${five()}<circle r="4"/></g>`,
tulipan:'<path d="M24 44V24M24 38c-6 0-10-3-11-8 6 0 10 3 11 8zM24 24c-7 0-9-7-8-15l5 5 3-7 3 7 5-5c1 8-1 15-8 15z"/>',
hoja:'<path d="M9 40C13 22 24 12 40 8c-2 16-12 28-31 32zM9 40l20-20M20 29l1-9M20 29l9 0"/>',
lazo:'<path d="M24 22C18 12 8 9 6 14c-2 5-1 14 4 16 5 1 11-3 14-8zM24 22c6-10 16-13 18-8 2 5 1 14-4 16-5 1-11-3-14-8zM22 25l-7 16 5-2 3 4 1-14M26 25l7 16-5-2-3 4"/>',
corazon:'<path d="M24 40C10 30 6 22 9 15c3-6 11-6 15 1 4-7 12-7 15-1 3 7-1 15-15 25z"/>',
regla:'<path d="M5 32L32 5l11 11-27 27zM11 26l4 4M16 21l3 3M21 16l4 4M26 11l3 3"/>',
compas:'<circle cx="24" cy="8" r="3"/><path d="M23 11L12 42M25 11l11 31M17 28q7 5 14 0"/>',
lapiz:'<path d="M8 40l3-11L32 8l8 8-21 21zM11 29l8 8M28 12l8 8"/>',
columna:'<path d="M11 8h26v5H11zM16 13v24M21 13v24M27 13v24M32 13v24M13 37h22M10 42h28"/>',
casa:'<path d="M7 24L24 9l17 15M12 20v21h24V20M20 41V29h8v12M31 14V9h4v9"/>',
estrella:'<path d="M24 7l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>',
brillo:'<path d="M24 9c1 10 4 14 14 15-10 1-13 5-14 15-1-10-4-14-14-15 10-1 13-5 14-15z"/>',
luna:'<path d="M35 34A16 16 0 1 1 25 8a13 13 0 0 0 10 26z"/>',
nube:'<path d="M14 35h20a7 7 0 0 0 1-14 10 10 0 0 0-19-2 8 8 0 0 0-2 16z"/>',
taza:'<path d="M9 20h25v10c0 6-4 11-12 11S9 36 9 30zM34 23c8-1 8 11-1 11M17 14c-2-3 2-4 0-7M25 14c-2-3 2-4 0-7"/>',
libro:'<path d="M24 14c-5-4-11-4-18-3v26c7-1 13-1 18 3 5-4 11-4 18-3V11c-7-1-13-1-18 3zM24 14v26"/>',
galleta:'<circle cx="24" cy="24" r="15"/><path d="M18 18h.1M29 17h.1M24 25h.1M17 29h.1M31 28h.1M25 34h.1" stroke-width="4"/>',
gato:'<path d="M12 20V8l8 6h8l8-6v12c3 13-3 20-12 20S9 33 12 20zM22 30l2 2 2-2M12 28H4M12 32l-7 2M36 28h8M36 32l7 2"/><path d="M19 24h.1M29 24h.1" stroke-width="4"/>',
ave:'<path d="M6 25c7 0 9-12 19-12 6 0 10 4 11 9l7 3-7 3c-2 7-8 10-15 10-7 0-12-5-15-13zM18 25c3 5 9 5 12 0M21 38v6M27 37v6"/><path d="M30 20h.1" stroke-width="3.5"/>',
huella:'<path d="M24 24c-6 0-11 7-10 12 1 4 6 3 10 3s9 1 10-3c1-5-4-12-10-12z"/><ellipse cx="11" cy="23" rx="3.5" ry="5"/><ellipse cx="19" cy="13" rx="3.5" ry="5.5"/><ellipse cx="29" cy="13" rx="3.5" ry="5.5"/><ellipse cx="37" cy="23" rx="3.5" ry="5"/>',
pastel:'<path d="M12 27h24l-4 15H16zM11 27c-4-6 2-10 6-9 1-8 13-8 14 0 4-1 10 3 6 9zM20 27l1 15M28 27l-1 15"/><circle cx="24" cy="9" r="2.5"/>',
helado:'<path d="M14 23h20L24 44zM13 23c-3-16 25-16 22 0zM18 31l9-8M21 38l9-9"/>',
cereza:'<circle cx="16" cy="34" r="7"/><circle cx="33" cy="36" r="7"/><path d="M17 27C19 17 26 10 35 7M33 29c-1-9 0-16 2-22 5 0 8 3 9 7-5 0-8-2-9-7"/>'}
export const DOODLES: Record<string, string[]> = {no: ['Ninguno'],flores:['Flores','flor','hoja','tulipan','flor','tulipan','hoja','tulipan','flor'],lazos:['Lazos','lazo','corazon','brillo','corazon','lazo','brillo','brillo','lazo'],taller:['Arquitectura','regla','casa','compas','columna','lapiz','casa','compas','regla'],cielo:['Cielo','luna','estrella','nube','brillo','nube','estrella','estrella','luna'],cafe:['Café y libros','taza','galleta','libro','corazon','taza','galleta','libro','corazon'],animales:['Animalitos','gato','huella','ave','corazon','huella','gato','huella','ave'],dulces:['Dulces','pastel','cereza','helado','corazon','cereza','pastel','cereza','helado']}
const spots=[[6,6,-12,1],[88,24,9,.8],[154,4,12,1],[42,84,10,.85],[114,90,-10,1.05],[166,132,8,.8],[4,152,-8,1],[84,162,12,.85]]

/* ── Encabezados, en una caja de 800 × 150. {p} papel, {d} dibujo, {b} suave, {c} oscuro ── */
const garden=()=>{let o='<rect width="800" height="150" fill="{d}" opacity=".5"/><circle cx="400" cy="64" r="40" fill="#fff" opacity=".6"/><path d="M0 150V112Q130 78 270 106T560 100 800 108V150z" fill="{b}" opacity=".45"/>'
 for(let i=0;i<21;i++){const x=12+i*39,h=44+(i*37%46),y=150-h,k=i%3
  o+=`<g transform="translate(${x} ${y})"><path d="M0 0Q${i%2?6:-6} ${h/2} 0 ${h}" stroke="#6f8259" stroke-width="2.5" fill="none"/><path d="M0 ${h*.7}q${i%2?16:-16}-3 ${i%2?19:-19}-17 ${i%2?-16:16} 1 ${i%2?-19:19} 17z" fill="#8a9c70"/>`
  +(k===0?`<g transform="scale(.9)">${five('fill="{c}"')}<circle r="4.5" fill="#f0cf8f"/></g>`:k===1?'<path d="M0 4c-12 0-14-12-12-24l7 8 5-11 5 11 7-8c2 12 0 24-12 24z" fill="{b}"/><path d="M0 4c-6-4-7-14 0-27 7 13 6 23 0 27z" fill="{c}" opacity=".35"/>':`<g transform="scale(.75)">${five('fill="#fff" stroke="{b}" stroke-width="1.5"')}<circle r="5" fill="#e9c48a"/></g>`)+'</g>'}return o}
const city=()=>{const arch=(x: number, w: number, y: number) =>`<path d="M${x} 138V${y+w/2}a${w/2} ${w/2} 0 0 1 ${w} 0V138z" fill="{c}" opacity=".8"/>`
 const cyp = (x: number) =>`<path d="M${x} 138c-11-14-9-46 0-66 9 20 11 52 0 66z" fill="#7f9367"/><path d="M${x} 138c4-16 5-44 0-66 9 20 11 52 0 66z" fill="#5f7349"/>`
 return`<rect width="800" height="150" fill="{d}" opacity=".55"/><circle cx="560" cy="44" r="24" fill="#fff" opacity=".75"/>
 <g stroke="{c}" stroke-width="1.8" stroke-linejoin="round" fill="{p}"><path d="M0 72h110v66H0zM700 62h100v76H700z"/><path d="M150 138V74h120v64zM140 74l70-34 70 34z"/><path d="M335 138V58h130v80z"/><path d="M352 58a48 44 0 0 1 96 0zM396 14V4M392 14h16l3 5h-22z"/><path d="M512 138V40h54v98zM506 40h66v-8h-66z"/><path d="M590 138V84h96v54zM584 84h108l-14-15h-80z"/></g>
 <g fill="{b}" opacity=".4"><path d="M438 58h27v80h-27zM548 40h18v98h-18zM256 74h14v64h-14zM670 84h16v54h-16z"/></g>
 <g stroke="{c}" stroke-width="5" opacity=".75"><path d="M166 80v58M188 80v58M232 80v58M254 80v58"/></g>${arch(201,18,98)}${arch(352,24,86)}${arch(388,24,86)}${arch(424,24,86)}${arch(602,18,104)}${arch(629,18,104)}${arch(656,18,104)}${arch(18,22,92)}${arch(60,22,92)}${arch(724,24,84)}
 <g fill="{c}" opacity=".7"><path d="M526 52h9v13h-9zM543 52h9v13h-9zM526 78h9v13h-9zM543 78h9v13h-9zM526 104h9v13h-9zM543 104h9v13h-9z"/></g>${cyp(126)}${cyp(302)}${cyp(488)}${cyp(712)}<path d="M0 138h800v12H0z" fill="{c}"/>`}
const sky=()=>{let o='<rect width="800" height="150" fill="{c}"/><circle cx="470" cy="58" r="58" fill="#fff" opacity=".07"/><path d="M492 92a38 38 0 1 1-24-68 31 31 0 0 0 24 68z" fill="#fbe9c6"/>'
 for(let i=0;i<46;i++)o+=`<circle cx="${(i*173)%800}" cy="${8+(i*61)%104}" r="${1+i%3*.6}" fill="#fff" opacity="${.45+i%4*.15}"/>`
 ;[[250,40,.6],[352,76,.42],[580,34,.5],[660,84,.36],[130,78,.44]].forEach(([x,y,s])=>o+=`<g transform="translate(${x} ${y}) scale(${s})" fill="#fbe9c6">${ICONS.brillo}</g>`)
 return o+'<path d="M0 150v-22q30-26 66-10 20-30 60-14 40-16 58 12 40-14 66 10 44-24 80 0 30-28 74-10 26-20 62 2 40-18 70 6 40-26 84-4 30-16 60 2 34-22 120 2v28z" fill="{p}" opacity=".28"/><path d="M0 150v-10q50-20 100 0 50-26 110-2 60-22 120 2 60-22 120 0 60-22 120 0 50-20 110 0 60-18 120 0v10z" fill="{p}"/>'}
const bow=()=>`<rect width="800" height="150" fill="{d}" opacity=".5"/><g opacity=".5" fill="#fff">${[...Array(27)].map((_,i)=>`<circle cx="${i*31}" cy="${i%2?26:124}" r="4"/>`).join('')}</g><path d="M0 62h800v26H0z" fill="{c}"/><path d="M0 66h800v4H0z" fill="#fff" opacity=".28"/><path d="M0 82h800v6H0z" fill="#000" opacity=".16"/><g transform="translate(311 10) scale(1.48)"><path d="M57 38C50 52 40 64 26 79l13-3 7 8c8-14 13-28 15-43zM63 38c7 14 17 26 31 41l-13-3-7 8c-8-14-13-28-15-43z" fill="{c}"/><path d="M63 38c7 14 17 26 31 41l-13-3-7 8c-8-14-13-28-15-43z" opacity=".18"/><path d="M59 34C46 14 24 2 12 7 1 12 3 40 13 48c11 7 33 0 46-10zM61 34C74 14 96 2 108 7c11 5 9 33-1 41-11 7-33 0-46-10z" fill="{b}"/><path d="M59 35C46 28 30 21 17 22c-3 7-2 15 1 20 13-1 28-3 41-7zM61 35c13-7 29-14 42-13 3 7 2 15-1 20-13-1-28-3-41-7z" fill="{c}"/><path d="M53 28c4-3 10-3 14 0 3 5 3 11 0 16-4 3-10 3-14 0-3-5-3-11 0-16z" fill="{b}" stroke="{c}" stroke-width="1.5"/></g>`
const cloth=()=>`<defs><pattern id="g" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M0 0h14v28H0zM0 0h28v14H0z" fill="{b}" opacity=".45"/></pattern></defs><path d="M0 0h800v112${[...Array(20)].map(()=>'a20 20 0 0 1-40 0').join('')}z" fill="{p}"/><path d="M0 0h800v112${[...Array(20)].map(()=>'a20 20 0 0 1-40 0').join('')}z" fill="url(#g)"/><path d="M0 104h800" stroke="{c}" stroke-width="2" stroke-dasharray="9 7"/>${[...Array(20)].map((_,i)=>`<circle cx="${20+i*40}" cy="117" r="3.5" fill="{c}"/>`).join('')}`
const shelf = () => { let o ='<rect width="800" height="150" fill="{d}" opacity=".5"/>',x=8;const C=['{c}','{b}','#fff','#8a9c70','{b}','#e6c48e','{c}']
 for(let i=0;x<792;i++){if(i%9===5){o+=`<g transform="translate(${x+22} 0)"><path d="M-14 104h28l-4 34h-20z" fill="{c}"/><path d="M0 106C-3 84-20 82-24 62c16 2 23 14 24 32C2 72 8 58 24 50c2 20-10 36-24 56z" fill="#7f9367"/></g>`;x+=54;continue}
  const w=16+i*7%13,h=66+i*29%40,k=C[i%7];o+=`<rect x="${x}" y="${138-h}" width="${w}" height="${h}" rx="2" fill="${k}" stroke="{c}" stroke-width="1.2"/><path d="M${x+3} ${138-h+12}h${w-6}M${x+3} ${138-h+17}h${w-6}M${x+3} 126h${w-6}" stroke="${k==='#fff'?'{c}':'#fff'}" stroke-width="1.6" opacity=".7"/>`;x+=w+2}
 return o+'<path d="M0 138h800v12H0z" fill="{c}"/>'}
const plan=()=>`<rect width="800" height="150" fill="{c}"/><g stroke="#fff" opacity=".16">${[...Array(41)].map((_,i)=>`<path d="M${i*20} 0v150"/>`).join('')}${[...Array(8)].map((_,i)=>`<path d="M0 ${i*20+5}h800"/>`).join('')}</g><g fill="none" stroke="#fff" stroke-width="3.5" opacity=".94"><path d="M120 28h180M340 28h340v100H480M440 128H120V28M260 28v34M260 92v36M420 28v44M420 104v24M560 28v60h40M640 88h40"/></g><g fill="none" stroke="#fff" stroke-width="1.3" opacity=".85"><path d="M300 28a40 40 0 0 0 40 40V28M260 62a30 30 0 0 1 30 30h-30M480 128a40 40 0 0 0-40-40v40M600 88a40 40 0 0 1 40-40v40M140 46h60v40h-60zM146 52h20v28h-20zM460 44h70v24h-70zM330 84h44v26h-44zM700 28v100M694 28h12M694 128h12M120 12h560M120 6v12M680 6v12"/><circle cx="610" cy="112" r="9"/></g>`
const leaves=()=>{let o='<rect width="800" height="150" fill="{d}" opacity=".45"/>';for(let i=0;i<34;i++){const x=i*25-6,l=30+i*47%72,G=['#8a9c70','#6f8259','#a3b28a'][i%3];o+=`<g transform="translate(${x} -4) rotate(${(i*31%36)-18})"><path d="M0 0c-14 ${l*.35}-12 ${l*.8} 0 ${l} 12-${l*.2} 14-${l*.65} 0-${l}z" fill="${G}"/><path d="M0 4v${l-10}" stroke="#fff" stroke-width="1.2" opacity=".5"/></g>`;if(i%5===2)o+=`<g transform="translate(${x+10} ${l*.7+14}) scale(.72)">${five('fill="{b}"')}<circle r="5" fill="#f0cf8f"/></g>`}return o}
export const HEADS: Record<string, [string, () => string]> = { jardin:['Jardín',garden],ciudad:['Ciudad',city],noche:['Noche',sky],lazo:['Lazo',bow],mantel:['Mantel',cloth],hojas:['Hojas',leaves],libros:['Libros',shelf],plano:['Planta',plan]}
/* Ramita para la esquina de la hoja, en una caja de 110 × 110 */
const corner='<g fill="none"><path d="M6 104C10 60 34 20 104 8" stroke="#8a9c70" stroke-width="2"/><g fill="#8a9c70"><path d="M12 78c14-2 22-10 22-22-13 1-21 9-22 22zM52 28c0-13 7-20 20-22 1 13-7 21-20 22zM30 48c-13-2-19-9-20-20 13 0 20 8 20 20zM62 24c5 10 14 14 26 10-5-10-15-14-26-10z"/></g>'+[[34,40,.85],[80,14,.6],[12,90,.6]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})">${five('fill="{b}"')}<circle r="4.5" fill="#f0cf8f"/></g>`).join('')+'</g>'

/* ── Opciones ── */
export const PAPERS: Record<string, string> = { liso: 'Liso', rayado: 'Rayado', cuadros: 'Cuadros', puntos: 'Puntos', margen: 'Margen', isometrico: 'Isométrico' }
export const EDGES: Record<string, string> = { no: 'Ninguno', feston: 'Festón', puntada: 'Puntada', cuadritos: 'Cuadritos', flores: 'Flores', doble: 'Doble línea', plano: 'Plano', fino: 'Fino', perlas: 'Perlitas', corazones: 'Corazones', liston: 'Listón' }
type Steps = Record<string, [name: string, value: number]>
export const DENS: Steps = { suave: ['Suave', 0.42], normal: ['Normal', 0.72], marcado: ['Marcado', 1] }
export const SIZE: Steps = { chico: ['Chicos', 150], medio: ['Medianos', 210], grande: ['Grandes', 300] }
export const TALL: Steps = { bajo: ['Bajo', 0.7], normal: ['Normal', 1], alto: ['Alto', 1.35] }
export const FS: Steps = { chica: ['Chica', 0.92], normal: ['Normal', 1], grande: ['Grande', 1.16] }
export const TITLE_FONTS: Record<string, string> = { elegante: 'Elegante', cursiva: 'Cursiva', sencilla: 'Sencilla', mano: 'A mano', maquina: 'Máquina' }
export const BODY_FONTS: Record<string, string> = { sencilla: 'Sencilla', clasica: 'Clásica', mano: 'A mano', maquina: 'Máquina' }
export const MINIS: Record<string, string> = { no: 'Ninguno', flor: 'Flor', tulipan: 'Tulipán', lazo: 'Lazo', corazon: 'Corazón', estrella: 'Estrella', luna: 'Luna', gato: 'Gatito', ave: 'Pajarito', taza: 'Taza', libro: 'Libro', pastel: 'Pastelito', cereza: 'Cerezas', compas: 'Compás', lapiz: 'Lápiz', casa: 'Casita' }

export const DEF: NoteLook = { tint: 'marfil', acc: 'igual', paper: 'rayado', dood: 'no', dens: 'normal', size: 'medio', edge: 'no', head: 'no', tall: 'normal', mini: 'no', tf: 'elegante', bf: 'sencilla', fs: 'normal' }
const KEYS = Object.keys(DEF) as (keyof NoteLook)[]
const VALID: Record<keyof NoteLook, object> = { tint: TINTS, acc: { igual: 1, ...HUES }, paper: PAPERS, dood: DOODLES, dens: DENS, size: SIZE, edge: EDGES, head: { no: 1, ...HEADS }, tall: TALL, mini: MINIS, tf: TITLE_FONTS, bf: BODY_FONTS, fs: FS }
/** Completa un diseño y descarta lo que esta versión no conozca. */
export function lookOf(look?: Partial<NoteLook> | null): NoteLook {
  const out = { ...DEF }
  for (const k of KEYS) { const v = look?.[k]; if (typeof v === 'string' && Object.hasOwn(VALID[k], v)) out[k] = v }
  return out
}
export const sameLook = (a: NoteLook, b: NoteLook) => KEYS.every((k) => a[k] === b[k])

const set = (tint: string, paper: string, dood: string, edge: string, head: string, more?: Partial<NoteLook>): NoteLook => ({ ...DEF, tint, paper, dood, edge, head, ...more })
/** Conjuntos listos: cambian todo el diseño de una vez. */
export const SETS: Record<string, NoteLook> = {
  Jardín: set('rosa', 'rayado', 'flores', 'flores', 'jardin'),
  Taller: set('cielo', 'cuadros', 'taller', 'plano', 'ciudad'),
  Lazos: set('marfil', 'puntos', 'lazos', 'feston', 'lazo', { tf: 'cursiva' }),
  Noche: set('lavanda', 'liso', 'cielo', 'puntada', 'noche'),
  Cafetería: set('marfil', 'rayado', 'cafe', 'cuadritos', 'mantel', { tf: 'mano', bf: 'mano', fs: 'grande' }),
  Biblioteca: set('vainilla', 'margen', 'cafe', 'fino', 'libros', { acc: 'durazno' }),
  Invernadero: set('salvia', 'puntos', 'flores', 'doble', 'hojas', { mini: 'tulipan' }),
  Planos: set('cielo', 'isometrico', 'no', 'plano', 'plano', { tf: 'sencilla', mini: 'compas' }),
  Dulces: set('durazno', 'liso', 'dulces', 'perlas', 'no', { acc: 'rosa', mini: 'pastel', tf: 'mano' }),
  Mascotas: set('lavanda', 'rayado', 'animales', 'corazones', 'no', { mini: 'gato' }),
  Clase: set('marfil', 'margen', 'no', 'no', 'no', { tf: 'sencilla' }),
  Sencillo: { ...DEF },
}

/* ── De diseño a estilos ── */
type Paint = { p: string; d: string; b: string; c: string }
const paintOf = (l: NoteLook): Paint & { r: string } => { const [, p, r] = TINTS[l.tint], [, , , d, b, c] = TINTS[l.acc === 'igual' ? l.tint : l.acc]; return { p, r, d, b, c } }
const memo = new Map<string, string>()
/** Un SVG con sus colores, listo para `background-image`. Se dibuja una sola vez. */
function pic(key: string, c: Paint, draw: () => string) {
  const k = `${key}|${c.p}|${c.b}`
  let url = memo.get(k)
  if (!url) { url = `url("data:image/svg+xml,${encodeURIComponent(draw().replace(/\{([pdbc])\}/g, (_, x: keyof Paint) => c[x]))}")`; memo.set(k, url) }
  return url
}
const svg = (box: string, body: string, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${attrs}>${body}</svg>`
const LINE = 'fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"'
const tile = (l: NoteLook) => l.dood === 'no' ? 'none' : pic(`t-${l.dood}`, paintOf(l), () => svg('0 0 210 210', spots.map(([x, y, r, s], i) => `<g transform="translate(${x} ${y}) rotate(${r} 24 24) scale(${s})">${ICONS[DOODLES[l.dood][i + 1]]}</g>`).join(''), `${LINE} stroke="{d}"`))
const head = (l: NoteLook) => l.head === 'no' ? 'none' : pic(`h-${l.head}`, paintOf(l), () => svg('0 0 800 150', `<rect width="800" height="150" fill="{p}"/>${HEADS[l.head][1]()}`))
const flower = (l: NoteLook, turn: number) => pic(`f-${turn}`, paintOf(l), () => svg('0 0 110 110', `<g transform="rotate(${turn} 55 55)">${corner}</g>`))
export const miniUrl = (l: NoteLook) => l.mini === 'no' ? 'none' : pic(`m-${l.mini}`, paintOf(l), () => svg('0 0 48 48', ICONS[l.mini], `${LINE.replace('fill="none"', 'fill="{p}"')} stroke="{c}"`))

const styles = new Map<string, CSSProperties>()
/** Variables de CSS de una hoja. Se guardan para no rehacerlas en cada tecla. */
export function lookVars(l: NoteLook): CSSProperties {
  const key = KEYS.map((k) => l[k]).join()
  let v = styles.get(key)
  if (!v) {
    const { p, r, d, b, c } = paintOf(l)
    v = {
      '--n-p': p, '--n-r': r, '--n-d': d, '--n-b': b, '--n-c': c, '--n-tile': tile(l), '--n-ts': `${SIZE[l.size][1]}px`, '--n-to': DENS[l.dens][1], '--n-head': head(l), '--n-hh': TALL[l.tall][1], '--n-fs': FS[l.fs][1], '--n-mini': miniUrl(l),
      ...(l.edge === 'flores' ? { '--n-f1': flower(l, 0), '--n-f2': flower(l, 180) } : {}),
      ...(l.edge === 'corazones' ? { '--n-heart': pic('corazon', paintOf(l), () => svg('0 0 48 48', ICONS.corazon, 'fill="{b}"')) } : {}),
    } as CSSProperties
    if (styles.size > 300) styles.clear()
    styles.set(key, v)
  }
  return v
}
/** Portada pequeña para la lista de notas. */
export const coverVars = (l: NoteLook) => { const c = paintOf(l); return { '--n-p': c.p, '--n-c': c.c, '--n-d': c.d, '--n-tile': tile(l), '--n-head': head(l) } as CSSProperties }
