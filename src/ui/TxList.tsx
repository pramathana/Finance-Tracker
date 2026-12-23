import { ArrowLeftRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { formatDay } from '../lib/dates'
import { effectOn, unknownCategory } from '../lib/ledger'
import type { Tx } from '../lib/types'
import { useData } from '../store'
import { useDialog } from './dialogs'
import { CategoryIcon } from './icons'
import { Dot, Money } from './kit'

const PAGE = 50

/** Daftar transaksi per hari. `forAccount` membuat tanda +/- mengikuti sudut pandang satu rekening. */
export function TxList({ txs, forAccount, dayTotals, first = PAGE }: { txs: Tx[]; forAccount?: string; dayTotals?: boolean; first?: number }) {
  const data = useData(), open = useDialog()
  const [limit, setLimit] = useState(first)
  const accounts = useMemo(() => new Map(data.accounts.map((a) => [a.id, a])), [data.accounts])
  const cats = useMemo(() => new Map(data.categories.map((c) => [c.id, c])), [data.categories])
  const days = useMemo(() => {
    const out: { date: string; items: Tx[] }[] = []
    for (const t of txs.slice(0, limit)) {
      const last = out.at(-1)
      if (last?.date === t.date) last.items.push(t)
      else out.push({ date: t.date, items: [t] })
    }
    return out
  }, [txs, limit])

  return (
    <div className="tx-list">
      {days.map((d) => (
        <section key={d.date}>
          <h3>{formatDay(d.date)}{dayTotals && d.items.length > 1 && <Money value={d.items.reduce((s, t) => s + t.amount, 0)} />}</h3>
          <ul>
            {d.items.map((t) => {
              const from = accounts.get(t.accountId), to = accounts.get(t.toAccountId ?? '')
              const cat = t.type === 'transfer' ? null : cats.get(t.categoryId ?? '') ?? unknownCategory('', t.type)
              const pocketName = (id?: string) => (id && cats.get(id)?.name) || ''
              const pocket = (id?: string) => (pocketName(id) ? ` (${pocketName(id)})` : '')
              const route = !to ? from?.name : from === to ? `${from?.name}, ${pocketName(t.fromCategoryId) || 'Tanpa kategori'} ke ${pocketName(t.categoryId) || 'Tanpa kategori'}`
                : `${from?.name}${pocket(t.fromCategoryId)} ke ${to.name}${pocket(t.categoryId)}`
              const label = cat ? cat.name : 'Pindah dana'
              const effect = forAccount ? effectOn(t, forAccount) : t.type === 'income' ? 1 : t.type === 'expense' ? -1 : 0
              return (
                <li key={t.id}>
                  <button type="button" className="tx" onClick={() => open({ kind: 'tx', type: t.type, tx: t })}>
                    <span className={`tx-icon ${t.type}`}>{cat ? <CategoryIcon icon={cat.icon} /> : <ArrowLeftRight size={18} strokeWidth={1.8} aria-hidden />}</span>
                    <span className="tx-main">
                      <b>{t.note || label}</b>
                      <small>
                        {t.note && <span>{label}</span>}
                        {from && <span><Dot color={from.color} />{route}</span>}
                      </small>
                    </span>
                    <span className="tx-amount"><Money value={t.amount} sign={effect > 0 ? '+' : effect < 0 ? '-' : undefined} /></span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {txs.length > limit && (
        <button type="button" className="btn soft" onClick={() => setLimit(limit + PAGE)}>Tampilkan {Math.min(PAGE, txs.length - limit)} lagi</button>
      )}
    </div>
  )
}
