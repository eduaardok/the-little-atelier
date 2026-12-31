import { useState } from 'react'
import { CaretLeftIcon, CaretRightIcon, PlusIcon, SlidersHorizontalIcon } from '@phosphor-icons/react'
import { add, getState, remove, update, useData, useProfile } from '../lib/db'
import type { TxKind } from '../lib/types'
import { addMonths, endOfMonth, fmtMonth, fmtMonthShort, fmtShort, relative, startOfMonth } from '../lib/dates'
import { cash, EXPENSES } from '../lib/labels'
import { budgetOf, history, inMonth, money, savedIn } from '../lib/stats'
import { Card, openSaving, openTx } from '../ui/forms'
import { Empty, Field, Num, PageHead, Ribbon, Seg } from '../ui/kit'
import { closeLeaf, openLeaf } from '../ui/sheet'
import { useToday } from '../lib/today'
import { STUDY } from '../lib/app'

export default function Finances() {
  const now = useToday(), { transactions: tx, budgets, savings } = useData(), cur = useProfile()!.currency
  const [month, setMonth] = useState(startOfMonth(now)), [kind, setKind] = useState<'todo' | TxKind>('todo'), [all, setAll] = useState(false)
  const m = money(tx, month), total = budgetOf(budgets, month, 'total')?.amount ?? 0, f = (n: number) => cash(n, cur)
  const list = inMonth(tx, month).filter((t) => kind === 'todo' || t.kind === kind).sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
  const cats = [...m.categories, ...budgets.filter((b) => b.month === month && b.category !== 'total' && b.amount > 0 && !m.categories.some((c) => c.name === b.category)).map((b) => ({ name: b.category, amount: 0 }))]
  const top = Math.max(1, ...cats.map((c) => Math.max(c.amount, budgetOf(budgets, month, c.name)?.amount ?? 0)))
  const thisMonth = month === startOfMonth(now), date = thisMonth ? now : month
  return <div className="page">
    <PageHead title={STUDY ? 'Dinero' : 'My Finances'} sub={STUDY ? 'Lo que entra, lo que sale y lo que guardas' : 'Finanzas personales'}><button className="btn" onClick={() => openTx(null, { kind: 'ingreso', date })}><PlusIcon size={18} />Ingreso</button><button className="btn main" onClick={() => openTx(null, { kind: 'gasto', date })}><PlusIcon size={18} />Gasto</button></PageHead>
    <section className="purse"><div><p>Dinero disponible</p><strong className="num">{f(m.available)}</strong><p className="small">Todo lo que ha entrado, menos gastos y ahorros.</p></div>
      <div className="purse-month"><div className="row"><button className="icon-btn" aria-label="Mes anterior" onClick={() => setMonth(addMonths(month, -1))}><CaretLeftIcon size={20} /></button><h2>{fmtMonth(month)}</h2><button className="icon-btn" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))}><CaretRightIcon size={20} /></button></div>
        <dl><div><dt>Entró</dt><dd className="num">{f(m.income)}</dd></div><div><dt>Gasté</dt><dd className="num">{f(m.spent)}</dd></div><div><dt>Ahorré</dt><dd className="num">{f(m.saved)}</dd></div></dl></div></section>
    <div className="half">
      <Card title="Presupuesto y categorías" action={<button className="btn tight" onClick={() => openLeaf(`Presupuesto de ${fmtMonth(month)}`, <BudgetForm month={month} />)}><SlidersHorizontalIcon size={16} />Ajustar</button>}>
        {total > 0 && <div className="budget"><p className="row between"><span>{m.spent > total ? <><b>Te pasaste por {f(m.spent - total)}</b></> : <>Te quedan <b className="num">{f(total - m.spent)}</b></>}</span><span className="muted small num">{f(m.spent)} de {f(total)}</span></p><Ribbon label="Presupuesto usado" value={(m.spent / total) * 100} over={m.spent > total} /></div>}
        {cats.length ? <ul className="cats">{cats.map((c) => { const b = budgetOf(budgets, month, c.name)?.amount ?? 0; return <li key={c.name} title={b ? `${f(c.amount)} de ${f(b)}` : f(c.amount)}><span className="row between"><span>{c.name}{b > 0 && c.amount > b && <span className="tag late"> Pasó el límite</span>}</span><span className="num">{f(c.amount)}{b > 0 && <span className="muted small"> de {f(b)}</span>}</span></span><span className="hbar"><i style={{ width: `${(c.amount / top) * 100}%` }} />{b > 0 && <b style={{ left: `${(b / top) * 100}%` }} />}</span></li> })}</ul>
          : <Empty title="Sin gastos este mes">Registra un gasto y aquí verás en qué se va tu dinero.</Empty>}
      </Card>
      <div className="stack" style={{ gap: 20, alignContent: 'start' }}>
        <Card title="Ahorros" action={<button className="btn tight" onClick={() => openSaving(null)}><PlusIcon size={16} />Meta</button>}>
          {savings.length ? <ul className="goals">{savings.map((s) => { const v = savedIn(tx, s.id); return <li key={s.id}><div className="row"><button className="grow t" onClick={() => openSaving(s)}>{s.name}<span className="muted small num">{f(v)} de {f(s.target)}{s.deadline ? `, para el ${fmtShort(s.deadline)}` : ''}</span></button><button className="btn tight" onClick={() => openTx(null, { kind: 'ahorro', savings_id: s.id, category: 'Ahorro', date: now })}>Aportar</button></div><Ribbon label={s.name} value={(v / s.target) * 100} /></li> })}</ul> : <Empty title="¿Para qué ahorras?">{STUDY ? 'Un viaje, un regalo, algo que necesitas.' : 'Un viaje, una tablet para dibujar, un vestido.'} Crea una meta y aporta poco a poco.</Empty>}
        </Card>
        <Trend month={month} />
      </div>
    </div>
    <Card title="Movimientos" action={<Seg label="Tipo" value={kind} options={[['todo', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['ahorro', 'Ahorros']]} onChange={setKind} />}>
      {list.length ? <><ul className="tx">{(all ? list : list.slice(0, 12)).map((t) => <li key={t.id}><button onClick={() => openTx(t)}><span className="grow"><span className="t">{t.note || (t.kind === 'ahorro' ? savings.find((s) => s.id === t.savings_id)?.name : t.category)}</span><span className="muted small">{[t.note && t.category, relative(t.date)].filter(Boolean).join(' · ')}</span></span><b className="num" data-k={t.kind}>{t.kind === 'ingreso' ? '+' : t.kind === 'gasto' ? '−' : ''}{f(t.amount)}</b></button></li>)}</ul>{list.length > 12 && <button className="btn quiet" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver los ${list.length}`}</button>}</> : <Empty title="Nada registrado">Los movimientos de {fmtMonth(month).toLowerCase()} aparecerán aquí.</Empty>}
    </Card>
  </div>
}
function Trend({ month }: { month: string }) {
  const h = history(useData().transactions, month), cur = useProfile()!.currency, top = Math.max(1, ...h.flatMap((x) => [x.income, x.spent]))
  const [sel, setSel] = useState(5), s = h[sel]
  if (h.every((x) => !x.income && !x.spent)) return null
  return <Card title="Últimos seis meses">
    <p className="legend small"><span><i style={{ background: 'var(--in, #b98336)' }} />Ingresos</span><span><i style={{ background: 'var(--out, #8e2f48)' }} />Gastos</span></p>
    <div className="trend">{h.map((x, i) => <button key={x.month} aria-pressed={i === sel} onPointerEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)} aria-label={`${fmtMonth(x.month)}: ingresos ${cash(x.income, cur)}, gastos ${cash(x.spent, cur)}`}><span><i style={{ height: `${(x.income / top) * 100}%`, background: 'var(--in, #b98336)' }} /><i style={{ height: `${(x.spent / top) * 100}%`, background: 'var(--out, #8e2f48)' }} /></span><small>{fmtMonthShort(x.month)}</small></button>)}</div>
    <p className="small num" aria-hidden><b>{fmtMonth(s.month)}</b> <span className="muted">Ingresos {cash(s.income, cur)}, gastos {cash(s.spent, cur)}</span></p>
  </Card>
}
function BudgetForm({ month }: { month: string }) {
  const { budgets, transactions } = useData()
  const set = (category: string, n: number | null) => { const b = budgetOf(getState().data.budgets, month, category); if (!n) { if (b) remove('budgets', b.id) } else if (b) update('budgets', b.id, { amount: n }); else add('budgets', { month, category, amount: n }) }
  const prev = budgets.filter((b) => b.month === addMonths(month, -1)), mine = budgets.filter((b) => b.month === month)
  const used = [...new Set([...EXPENSES, ...transactions.filter((t) => t.kind === 'gasto' && t.date >= month && t.date <= endOfMonth(month)).map((t) => t.category)])]
  const parts = mine.filter((b) => b.category !== 'total').reduce((a, b) => a + b.amount, 0), total = budgetOf(budgets, month, 'total')?.amount, cur = useProfile()!.currency
  return <><div className="leaf-body">
    <Field label="Para todo el mes"><Num auto value={total} onChange={(n) => set('total', n)} placeholder="0,00" /></Field>
    {!mine.length && prev.length > 0 && <button className="btn" onClick={() => prev.forEach((b) => set(b.category, b.amount))}>Usar el del mes anterior</button>}
    <h3>Límite por categoría</h3>
    <div className="two">{used.map((c) => <Field key={c} label={c}><Num value={budgetOf(budgets, month, c)?.amount} onChange={(n) => set(c, n)} placeholder="Sin límite" /></Field>)}</div>
    {total != null && parts > total && <p className="small warn">Las categorías suman {cash(parts, cur)}, más que el presupuesto del mes.</p>}
  </div><div className="leaf-foot"><span className="muted small">Se guarda solo</span><button className="btn main" onClick={closeLeaf}>Listo</button></div></>
}
