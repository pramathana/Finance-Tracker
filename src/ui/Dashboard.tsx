import { Eye, EyeOff, Plus } from 'lucide-react'
import { formatMonth, addMonths, greeting, monthKey, todayISO } from '../lib/dates'
import { alive, byCategory, monthlySeries, newestFirst, summarize, totalBalance } from '../lib/ledger'
import { setSettings, useData, useSettings } from '../store'
import { AccountsPanel } from './Accounts'
import { CategoryBars, FlowChart } from './Charts'
import { useDialog } from './dialogs'
import { fit, Money, MonthNav, useMoney } from './kit'
import { SyncBanner } from './SyncSection'
import { TxList } from './TxList'

const RECENT = 8

export function Dashboard({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const data = useData(), { hideAmounts } = useSettings(), open = useDialog(), money = useMoney()
  const now = summarize(data, month), prev = summarize(data, addMonths(month, -1))
  const prevName = formatMonth(addMonths(month, -1)).split(' ')[0]
  // Grafik berhenti di bulan ini, kecuali yang dipilih lebih lama dari 6 bulan terakhir.
  const current = monthKey(todayISO())
  const end = month > addMonths(current, -6) ? current : month
  const cats = byCategory(data, 'expense', month)
  const txs = alive(data.txs).filter((t) => monthKey(t.date) === month).sort(newestFirst)
  const total = totalBalance(data)

  return (
    <>
      <header className="hero">
        <div>
          <p className="greet">{greeting()}{data.profile.name.trim() && `, ${data.profile.name.trim()}`}</p>
          <h1 style={fit(money.full(total))}><span className="sr-only">Total dana </span><Money value={total} />
            <button type="button" className="icon-btn" onClick={() => setSettings({ hideAmounts: !hideAmounts })} aria-label={hideAmounts ? 'Tampilkan nominal' : 'Sembunyikan nominal'}>
              {hideAmounts ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </h1>
          <p className="sub">Total dana di semua rekening saat ini</p>
        </div>
        <button type="button" className="btn solid lg desk" onClick={() => open({ kind: 'tx', type: 'expense' })}><Plus size={18} aria-hidden />Catat transaksi</button>
      </header>

      <SyncBanner />
      <AccountsPanel />

      <MonthNav month={month} onChange={(m) => m && setMonth(m)} />

      <div className="dash-grid">
        <section className="panel glass">
          <header className="panel-head"><h2>Arus dana {formatMonth(month)}</h2></header>
          <dl className="figures">
            <div><dt>Income</dt><dd style={fit(money.full(now.income))}><Money value={now.income} /></dd><dd className="note">{prevName} <Money value={prev.income} /></dd></div>
            <div><dt>Outcome</dt><dd style={fit(money.full(now.expense))}><Money value={now.expense} /></dd><dd className="note">{prevName} <Money value={prev.expense} /></dd></div>
            <div><dt>{now.net < 0 ? 'Kurang' : 'Sisa'}</dt><dd style={fit(money.full(Math.abs(now.net)))}><Money value={Math.abs(now.net)} /></dd><dd className="note">{now.net < 0 ? 'Outcome melebihi income' : 'Income dikurangi outcome'}</dd></div>
          </dl>
          <FlowChart rows={monthlySeries(data, end, 6)} month={month} onPick={setMonth} />
        </section>

        <section className="panel glass cats">
          <header className="panel-head"><h2>Outcome per kategori</h2></header>
          {cats.length
            ? <CategoryBars rows={cats} onPick={(id) => { location.hash = `#/outcome?kategori=${encodeURIComponent(id)}` }} />
            : <p className="empty">Belum ada outcome di {formatMonth(month)}.</p>}
        </section>

        <section className="panel glass recent">
          <header className="panel-head"><h2>Transaksi terakhir</h2></header>
          {txs.length ? <TxList txs={txs.slice(0, RECENT)} /> : (
            <div className="empty">
              <p>Belum ada transaksi di {formatMonth(month)}.</p>
              <button type="button" className="btn soft" onClick={() => open({ kind: 'tx', type: 'expense' })}><Plus size={16} aria-hidden />Catat transaksi</button>
            </div>
          )}
          {txs.length > RECENT && (
            <div className="row"><a className="btn soft" href="#/income">Semua income</a><a className="btn soft" href="#/outcome">Semua outcome</a></div>
          )}
        </section>
      </div>
    </>
  )
}
