import { Plus, Search, X } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { addMonths, formatMonth, monthKey } from '../lib/dates'
import { alive, newestFirst, summarize } from '../lib/ledger'
import type { Kind } from '../lib/types'
import { useData } from '../store'
import { useDialog } from './dialogs'
import { fit, Money, MonthNav, useMedia, useMoney } from './kit'
import { PlanPanel } from './PlanPanel'
import { EntryForm, TYPE_LABEL } from './TxForm'
import { TxList } from './TxList'

/** Halaman Income dan Outcome: daftar di kiri, form catat selalu siap di kanan. */
export function TxPage({ kind, month, setMonth, initialCategory }: {
  kind: Kind; month: string | null; setMonth: (m: string | null) => void; initialCategory: string
}) {
  const data = useData(), open = useDialog(), money = useMoney(), wide = useMedia('(min-width: 1100px)')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(initialCategory)
  const [account, setAccount] = useState('')
  const label = TYPE_LABEL[kind]

  const mine = alive(data.txs).filter((t) => t.type === kind)
  // Pilihan filter memuat kategori dan rekening terhapus selama masih dipakai transaksi.
  const usedCats = new Set(mine.map((t) => t.categoryId)), usedAccs = new Set(mine.map((t) => t.accountId))
  const cats = data.categories.filter((c) => c.kind === kind && (!c.deletedAt || usedCats.has(c.id))).sort((a, b) => a.order - b.order)
  const accs = data.accounts.filter((a) => !a.deletedAt || usedAccs.has(a.id)).sort((a, b) => a.order - b.order)
  const catName = new Map(data.categories.map((c) => [c.id, c.name])), accName = new Map(data.accounts.map((a) => [a.id, a.name]))

  // Ditunda: huruf yang diketik tampil dulu, daftar menyusul.
  const q = useDeferredValue(query).trim().toLowerCase(), qDigits = /^[\d.]+$/.test(q) ? q.replace(/\./g, '') : ''
  const filtered = !!(q || category || account)
  const txs = mine.filter((t) =>
    (!month || monthKey(t.date) === month) && (!category || t.categoryId === category) && (!account || t.accountId === account) &&
    (!q || `${t.note} ${catName.get(t.categoryId ?? '') ?? ''} ${accName.get(t.accountId) ?? ''}`.toLowerCase().includes(q) || (!!qDigits && String(t.amount).includes(qDigits))),
  ).sort(newestFirst)
  const sum = txs.reduce((s, t) => s + t.amount, 0)
  const prevMonth = month && addMonths(month, -1)
  const clear = () => { setQuery(''); setCategory(''); setAccount('') }

  return (
    <>
      <div className="tx-page">
        <div className="stack">
          <header className="hero">
            <div>
              <p className="greet">{label} {month ? formatMonth(month) : 'semua waktu'}{filtered && ', sesuai filter'}</p>
              <h1 style={fit(money.full(sum))}><Money value={sum} /></h1>
              <p className="sub">
                {txs.length} transaksi{prevMonth && !filtered && <>, {formatMonth(prevMonth).split(' ')[0]} lalu <Money value={summarize(data, prevMonth)[kind]} /></>}
              </p>
            </div>
          </header>
          <div className="filters">
            <MonthNav month={month} onChange={setMonth} allowAll />
            <div className="filter-row">
              <label className="search glass"><Search size={16} aria-hidden /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Cari ${label.toLowerCase()}`} aria-label={`Cari ${label.toLowerCase()}`} /></label>
              <select className="select glass" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter kategori">
                <option value="">Semua kategori</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="select glass" value={account} onChange={(e) => setAccount(e.target.value)} aria-label="Filter rekening">
                <option value="">Semua rekening</option>
                {accs.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              {filtered && <button type="button" className="chip" onClick={clear}><X size={14} aria-hidden />Hapus filter</button>}
            </div>
          </div>
          <PlanPanel kind={kind} />
          <section className="panel glass">
            <h2 className="sr-only">Daftar {label.toLowerCase()}</h2>
            {txs.length ? <TxList key={`${month}|${category}|${account}|${q}`} txs={txs} dayTotals /> : (
              <div className="empty">
                {filtered
                  ? <><p>Tidak ada {label.toLowerCase()} yang cocok{month && ` di ${formatMonth(month)}`}.</p><button type="button" className="btn soft" onClick={clear}>Hapus filter</button></>
                  : <><p>Belum ada {label.toLowerCase()}{month && ` di ${formatMonth(month)}`}. {wide && 'Catat yang pertama lewat form di samping.'}</p>
                      {!wide && <button type="button" className="btn soft" onClick={() => open({ kind: 'tx', type: kind })}><Plus size={16} aria-hidden />Catat {label.toLowerCase()}</button>}</>}
              </div>
            )}
          </section>
        </div>
        {wide && (
          <aside className="panel glass entry">
            <div className="entry-body stack">
              <h2>Catat {label.toLowerCase()}</h2>
              <EntryForm kind={kind} />
            </div>
          </aside>
        )}
      </div>
    </>
  )
}
