import { useState } from 'react'
import { BLOCKS, GLASS, savePrefs, THEMES, usePrefs } from '../lib/prefs'
import { quoteFor } from '../lib/quotes'
import { today } from '../lib/dates'
import { Bow } from './art'
import { Field, Seg } from './kit'
import { closeLeaf, openLeaf } from './sheet'

function Style() {
  const p = usePrefs(), hide = p.hide ?? [], theme = p.theme ?? 'vino', glass = GLASS.find(([k]) => k === p.glass) ?? GLASS[1]
  const [quote, setQuote] = useState(p.quote ?? '')
  return <>
    <div className="leaf-body" style={{ gap: 26 }}>
      <div className="stack"><h3>Color de tu atelier</h3>
        <div className="themes" role="group" aria-label="Color de tu atelier">{THEMES.map(([k, t]) => <button key={k} type="button" data-theme={k} aria-pressed={theme === k} onClick={() => savePrefs({ theme: k })}>
          <span className="theme-pic" aria-hidden><i /><span><Bow size={30} /><u /><u /></span></span>{t}</button>)}</div>
      </div>
      <div className="stack"><h3>Efecto vidrio</h3>
        <Seg full label="Efecto vidrio" value={glass[0]} options={GLASS.map(([k, t]) => [k, t] as const)} onChange={(k) => savePrefs({ glass: k })} />
        <p className="muted small">{glass[2]}</p>
      </div>
      <div className="stack"><h3>Tu Home</h3>
        <Field label="Tu frase" hint="Si la dejas vacía, verás una distinta cada día."><input className="input" maxLength={140} placeholder={quoteFor(today())} value={quote} onChange={(e) => { setQuote(e.target.value); savePrefs({ quote: e.target.value }) }} /></Field>
        <div className="field"><span>Qué quieres ver</span><ul className="switches">{BLOCKS.map(([k, t]) => <li key={k}><label><span>{t}</span><input type="checkbox" role="switch" checked={!hide.includes(k)} onChange={(e) => savePrefs({ hide: e.target.checked ? hide.filter((x) => x !== k) : [...hide, k] })} /></label></li>)}</ul></div>
      </div>
      <p className="muted small">El color y la portada de cada cuaderno se eligen al editar la materia.</p>
    </div>
    <div className="leaf-foot"><span className="muted small">Se guarda solo</span><button className="btn main" onClick={closeLeaf}>Listo</button></div>
  </>
}
export const openStyle = () => openLeaf('Personaliza tu atelier', <Style />)
