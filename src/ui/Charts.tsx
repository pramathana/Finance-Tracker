import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { formatMonth, formatMonthShort } from '../lib/dates'
import type { byCategory, monthlySeries } from '../lib/ledger'
import type { Category, ColorKey, Kind } from '../lib/types'
import { CategoryIcon } from './icons'
import { Money, useMoney } from './kit'

function niceMax(n: number): number {
  if (n <= 0) return 100_000
  const p = 10 ** Math.floor(Math.log10(n))
  return [1, 2, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= n)!
}

/** Batang berpasangan income dan outcome per bulan. Klik bulan untuk memilihnya. */
export function FlowChart({ rows, month, onPick }: { rows: ReturnType<typeof monthlySeries>; month: string; onPick: (m: string) => void }) {
  const money = useMoney()
  const [tip, setTip] = useState<number | null>(null)
  const max = niceMax(Math.max(...rows.flatMap((r) => [r.income, r.expense])))
  const h = (n: number) => (n ? `max(3px, ${(n / max) * 100}%)` : '0')
  return (
    <div className="flow">
      <div className="legend"><span><i className="in" />Income</span><span><i className="out" />Outcome</span></div>
      <div className="plot">
        <div className="gridlines" aria-hidden>{[max, max / 2, 0].map((v) => <span key={v}><em>{v ? money.short(v) : '0'}</em></span>)}</div>
        <div className="cols">
          {rows.map((r, i) => (
            <button key={r.month} type="button" className={`col ${r.month === month ? 'on' : ''}`} aria-pressed={r.month === month}
              aria-label={`${formatMonthShort(r.month)} ${r.month.slice(0, 4)}: income ${money.full(r.income)}, outcome ${money.full(r.expense)}`}
              onClick={() => onPick(r.month)} onPointerEnter={() => setTip(i)} onPointerLeave={() => setTip(null)} onFocus={() => setTip(i)} onBlur={() => setTip(null)}>
              <span className="bars"><i className="in" style={{ height: h(r.income) }} /><i className="out" style={{ height: h(r.expense) }} /></span>
              <span className="tick">{formatMonthShort(r.month)}</span>
              {tip === i && (
                <span className={`tip ${i === 0 ? 'start' : i === rows.length - 1 ? 'end' : ''}`} aria-hidden>
                  <small>{formatMonth(r.month)}</small>
                  <span><i className="in" /><b>{money.full(r.income)}</b> Income</span>
                  <span><i className="out" /><b>{money.full(r.expense)}</b> Outcome</span>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Kategori terbesar. Satu warna, karena yang dibandingkan panjangnya. */
export function CategoryBars({ rows, onPick, limit = 7, kind = 'expense', picked, color, onRemove }: {
  rows: ReturnType<typeof byCategory>; onPick?: (id: string) => void; limit?: number; kind?: Kind; picked?: string; color?: ColorKey
  /** Diisi = baris yang nilainya nol punya tombol hapus. */
  onRemove?: (c: Category) => void
}) {
  const [all, setAll] = useState(false)
  const total = rows.reduce((s, r) => s + r.total, 0)
  const share = (t: number) => (t && total ? `${Math.round((t / total) * 100) || '<1'}%` : '0%')
  const Row = onPick ? 'button' : 'div'
  return (
    <>
      <ul className={`cat-bars ${kind}`}>
        {(all ? rows : rows.slice(0, limit)).map(({ category: c, total: t }) => (
          <li key={c.id}>
            <Row className={`cat-row ${c.id === picked ? 'on' : ''}`} {...(onPick && {
              type: 'button', onClick: () => onPick(c.id), title: `Lihat transaksi ${c.name}`, 'aria-pressed': picked === undefined ? undefined : c.id === picked,
            })}>
              <span className="tx-icon"><CategoryIcon icon={c.icon} /></span>
              <span className="cat-name">{c.name}</span>
              <span className="cat-total"><Money value={t} /></span>
              <span className="track">{t > 0 && <i style={{ width: `${(t / rows[0].total) * 100}%`, background: color && `var(--c-${color})` }} />}</span>
              <small>{share(t)}</small>
            </Row>
            {onRemove && t === 0 && <button type="button" className="icon-btn" onClick={() => onRemove(c)} aria-label={`Hapus ${c.name}`} title={`Hapus ${c.name}`}><Trash2 size={17} /></button>}
          </li>
        ))}
      </ul>
      {rows.length > limit && (
        <button type="button" className="btn soft" onClick={() => setAll(!all)}>{all ? 'Ringkas' : `Tampilkan ${rows.length - limit} kategori lagi`}</button>
      )}
    </>
  )
}
