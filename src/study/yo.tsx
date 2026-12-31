import type { ReactNode } from 'react'
import { saveProfile, useProfile } from '../lib/db'
import { GLASS, savePrefs, usePrefs } from '../lib/prefs'
import { Card } from '../ui/forms'
import { Field, PageHead } from '../ui/kit'
import { Birthday, Reminders, Safety } from '../ui/settings'
import { GLASS_NOTE, MODES } from './look'

const Pick = <T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) =>
  <div className="field"><span>{label}</span><div className="t-pick" role="group" aria-label={label}>{options.map(([k, t]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{t}</button>)}</div></div>
const Part = ({ title, children }: { title: string; children: ReactNode }) => <Card title={title}><div className="stack">{children}</div></Card>
export default function Yo() {
  const p = useProfile()!, prefs = usePrefs(), modo = MODES.find(([k]) => k === prefs.modo)?.[0] ?? 'claro', glass = GLASS.find(([k]) => k === prefs.glass)?.[0] ?? 'medio'
  return <div className="page">
    <PageHead title="Yo" sub="Apariencia y ajustes" />
    <div className="t-cols"><div className="stack">
      <Part title="Apariencia"><Pick label="Modo" value={modo} options={MODES} onChange={(m) => savePrefs({ modo: m })} />
        <Pick label="Efecto vidrio" value={glass} options={GLASS.map(([k, t]) => [k, t] as const)} onChange={(g) => savePrefs({ glass: g })} /><p className="muted small">{GLASS_NOTE[glass]}</p></Part>
      <Part title="Tus datos"><Field label="Tu nombre"><input className="input" maxLength={60} value={p.display_name} onChange={(e) => saveProfile({ display_name: e.target.value })} /></Field>
        <Field label="Símbolo de moneda"><input className="input" maxLength={4} defaultValue={p.currency} onChange={(e) => e.target.value.trim() && saveProfile({ currency: e.target.value.trim() })} /></Field>
        <div className="stack"><span className="t-lab">Tu cumpleaños</span><Birthday /></div></Part>
    </div><div className="stack"><Part title="Recordatorios"><Reminders /></Part><Part title="Seguridad y respaldo"><Safety /></Part></div></div>
  </div>
}
