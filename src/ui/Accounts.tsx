import { ArrowLeftRight, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { ACCOUNT_PRESETS } from '../lib/defaults'
import { accountBalances, accountSummary, alive, byCategory, newestFirst, ordered } from '../lib/ledger'
import { formatRp, groupDigits, parseAmount } from '../lib/money'
import { categoryGroups, nameKey, pockets } from '../lib/pocket'
import type { Category, ColorKey, Tx } from '../lib/types'
import { newId, remove, save, setHiddenPockets, useData } from '../store'
import { CategoryBars } from './Charts'
import { useDialog } from './dialogs'
import { attempt, ConfirmDialog, Dialog, Dot, Field, fit, Money, MoneyInput, toast, useMoney } from './kit'
import { TxList } from './TxList'

const COLOR_NAMES: Record<ColorKey, string> = {
  yellow: 'Kuning', blue: 'Biru', orange: 'Oranye', aqua: 'Toska', violet: 'Ungu', green: 'Hijau', magenta: 'Merah muda', red: 'Merah',
}
const COLORS = Object.keys(COLOR_NAMES) as ColorKey[]

/** Bagian "dana ada di mana": tabung pembagian saldo dan kartu tiap rekening. */
export function AccountsPanel() {
  const data = useData(), open = useDialog(), money = useMoney()
  const balances = accountBalances(data)
  const used = new Set(alive(data.txs).flatMap((t) => [t.accountId, t.toAccountId]))
  const accounts = ordered(data.accounts).map((a) => ({ ...a, balance: balances.get(a.id) ?? 0 }))
  const filled = accounts.filter((a) => a.balance > 0)
  const sum = filled.reduce((s, a) => s + a.balance, 0)
  const share = (n: number) => (sum ? (n / sum) * 100 : 0)
  const shareText = (n: number) => { const p = share(n); return p > 0 && p < 1 ? '<1%' : `${Math.round(p)}%` }

  return (
    <section className="panel glass accounts">
      <header className="panel-head">
        <h2>Dana kamu ada di mana</h2>
        <div className="row">
          <button type="button" className="btn soft" onClick={() => open({ kind: 'tx', type: 'transfer' })}><ArrowLeftRight size={16} aria-hidden />Pindah dana</button>
          <button type="button" className="btn soft" onClick={() => open({ kind: 'account-form' })}><Plus size={16} aria-hidden />Rekening</button>
        </div>
      </header>
      <div className="tube">
        {filled.map((a) => (
          <button key={a.id} type="button" className={`seg c-${a.color}`} style={{ flexGrow: a.balance / sum }}
            title={`${a.name}: ${money.full(a.balance)} (${shareText(a.balance)})`}
            aria-label={`${a.name}, ${money.full(a.balance)}, ${shareText(a.balance)} dari total`} onClick={() => open({ kind: 'account', id: a.id })}>
            {share(a.balance) >= 9 && <span>{shareText(a.balance)}</span>}
          </button>
        ))}
        {!sum && <p>Masih kosong. Pilih rekening di bawah, lalu isi saldonya sekarang.</p>}
      </div>
      <ul className="account-grid">
        {accounts.map((a) => {
          const untouched = a.balance === 0 && !used.has(a.id)
          return (
            <li key={a.id}>
              <button type="button" className="account-card" onClick={() => open({ kind: untouched ? 'account-form' : 'account', id: a.id })}>
                <span className="account-name"><Dot color={a.color} /><span>{a.name}</span></span>
                <span className="account-balance" style={fit(money.full(a.balance))}><Money value={a.balance} /></span>
                <small>{untouched ? 'Isi saldo' : a.balance < 0 ? 'Saldo minus' : `${shareText(a.balance)} dari total`}</small>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function AccountDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const data = useData(), open = useDialog(), money = useMoney()
  const [picked, setPicked] = useState('')
  // Diurungkan di dalam dialog, karena notifikasi di luar dialog tidak bisa diklik.
  const [removed, setRemoved] = useState<Category[]>([])
  const a = data.accounts.find((x) => x.id === id)
  if (!a) return null
  const sum = accountSummary(data, id), balance = sum.balance
  const txs = alive(data.txs).filter((t) => t.accountId === id || t.toAccountId === id).sort(newestFirst)
  const kept = pockets(data, id)
  const groups = ([['income', 'Income'], ['expense', 'Outcome']] as const).map(([kind, label]) => ({ kind, label, rows: byCategory(data, kind, null, id) }))
  const pickedName = data.categories.find((c) => c.id === picked)?.name
  const pick = (c: string) => setPicked(c === picked ? '' : c)
  const group = categoryGroups(data), isPicked = (c?: string) => !!c && group(c).id === picked
  /** Transaksi yang menyentuh dana kategori terpilih di rekening ini. */
  const touches = (t: Tx) => (t.type !== 'transfer' ? isPicked(t.categoryId)
    : (t.toAccountId === id && isPicked(t.categoryId)) || (t.accountId === id && isPicked(t.fromCategoryId)))
  const empty = kept.list.filter((p) => p.left === 0).map((p) => p.category)
  const drop = (cats: Category[]) => {
    if (!attempt(() => setHiddenPockets(id, (keys) => [...keys, ...cats.map((c) => nameKey(c.name))]))) return
    setRemoved(cats)
    if (cats.some((c) => c.id === picked)) setPicked('')
  }
  const undrop = () => {
    const back = new Set(removed.map((c) => nameKey(c.name)))
    if (attempt(() => setHiddenPockets(id, (keys) => keys.filter((k) => !back.has(k))))) setRemoved([])
  }
  const parts: [string, number][] = [
    ['Saldo awal', sum.initial], ['Income', sum.income], ['Outcome', -sum.expense],
    ['Pindah dana masuk', sum.transferIn], ['Pindah dana keluar', -sum.transferOut],
  ]
  return (
    <Dialog title={a.name} onClose={onClose}>
      <div className="stack">
        <p className="account-hero" style={fit(money.full(balance))}><Dot color={a.color} /><Money value={balance} /></p>
        <div className="row">
          <button type="button" className="btn solid" onClick={() => open({ kind: 'tx', type: 'expense', accountId: id })}><Plus size={16} aria-hidden />Catat</button>
          <button type="button" className="btn soft" onClick={() => open({ kind: 'tx', type: 'transfer', accountId: id })}><ArrowLeftRight size={16} aria-hidden />Pindah dana</button>
          <button type="button" className="btn soft" onClick={() => open({ kind: 'account-form', id })}><Pencil size={16} aria-hidden />Ubah</button>
        </div>
        <section>
          <h3 className="group-head"><span>Dana per kategori</span></h3>
          {kept.list.length > 0
            ? <CategoryBars rows={kept.list.map((p) => ({ category: p.category, total: p.left }))} color={a.color} limit={8} picked={picked} onPick={pick} onRemove={(c) => drop([c])} />
            : <p className="hint">Belum ada kategori di {a.name}. Klik Pindah dana untuk membagi uangnya ke kategori.</p>}
          {(empty.length > 1 || removed.length > 0) && (
            <div className="row pocket-tools">
              {empty.length > 1 && <button type="button" className="chip" onClick={() => drop(empty)}><Trash2 size={14} aria-hidden />Hapus {empty.length} kategori kosong</button>}
              {removed.length > 0 && (
                <p className="hint" role="status">{removed.length === 1 ? removed[0].name : `${removed.length} kategori`} dihapus dari {a.name}. <button type="button" className="link" onClick={undrop}>Urungkan</button></p>
              )}
            </div>
          )}
          <dl className="sums">
            {kept.list.length > 0 && kept.free !== 0 && <div><dt>Tanpa kategori</dt><dd><Money value={kept.free} /></dd></div>}
            <div className="total"><dt>Total uang di {a.name}</dt><dd><Money value={balance} /></dd></div>
          </dl>
        </section>
        {txs.length ? (
          <>
            <section>
              <h3 className="group-head">
                <span>Riwayat{pickedName && ` ${pickedName}`}</span>
                {picked && <button type="button" className="chip" onClick={() => setPicked('')}><X size={14} aria-hidden />Semua transaksi</button>}
              </h3>
              <TxList key={picked} txs={picked ? txs.filter(touches) : txs} forAccount={id} first={5} />
            </section>
            <section className="stack flow-detail">
              <h3 className="group-head"><span>Income dan outcome</span></h3>
              {groups.map((g) => g.rows.length > 0 && (
                <div key={g.kind}>
                  <h4 className="group-head"><span>{g.label}</span><Money value={sum[g.kind]} /></h4>
                  <CategoryBars kind={g.kind} rows={g.rows} limit={5} />
                </div>
              ))}
              <dl className="sums">
                {parts.map(([label, value]) => value !== 0 && <div key={label}><dt>{label}</dt><dd><Money value={Math.abs(value)} sign={value < 0 ? '-' : '+'} /></dd></div>)}
              </dl>
            </section>
          </>
        ) : <p className="empty">Belum ada transaksi di {a.name}.</p>}
      </div>
    </Dialog>
  )
}

export function AccountFormDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const data = useData()
  const a = data.accounts.find((x) => x.id === id)
  const accounts = ordered(data.accounts)
  const current = a ? accountBalances(data).get(a.id) ?? 0 : 0
  const startText = current > 0 ? groupDigits(String(current)) : ''
  const [name, setName] = useState(a?.name ?? '')
  const [color, setColor] = useState<ColorKey>(a?.color ?? COLORS.find((c) => !accounts.some((x) => x.color === c)) ?? 'blue')
  const [balance, setBalance] = useState(startText)
  const [errors, setErrors] = useState({ name: '', balance: '' })
  const [deleting, setDeleting] = useState(false)
  const taken = (n: string) => accounts.some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())

  const submit = () => {
    const clean = name.trim()
    // Saldo yang tidak disentuh dibiarkan, termasuk yang sedang minus.
    const target = balance === startText ? current : /^0*$/.test(balance) ? 0 : parseAmount(balance)
    const e = {
      name: !clean ? 'Beri nama rekeningnya.' : taken(clean) ? `Rekening "${clean}" sudah ada.` : '',
      balance: target === null ? 'Tulis saldo dengan angka, misalnya 1.500.000 atau 1,5jt.' : '',
    }
    setErrors(e)
    if (e.name || target === null) return
    const initial = (a?.initial ?? 0) + target - current
    const order = a?.order ?? Math.max(-1, ...data.accounts.map((x) => x.order)) + 1
    if (attempt(() => save('accounts', { ...a, id: id ?? newId(), name: clean, color, initial, order }))) {
      toast(`Rekening ${clean} tersimpan`)
      onClose()
    }
  }

  return (
    <Dialog title={a ? `Ubah ${a.name}` : 'Rekening baru'} onClose={onClose} size="sm">
      <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
        <Field label="Nama bank atau dompet" error={errors.name}>
          {(fid) => <input id={fid} className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} data-autofocus={!a || undefined} placeholder="Contoh: BRI" />}
        </Field>
        {!a && (
          <div className="quick">
            {ACCOUNT_PRESETS.filter((p) => !taken(p)).map((p) => (
              <button key={p} type="button" className={`chip ${p === name ? 'on' : ''}`} onClick={() => setName(p)}>{p}</button>
            ))}
          </div>
        )}
        <Field label="Saldo sekarang" error={errors.balance}
          hint={a ? 'Isi sesuai saldo asli di aplikasinya. Selisihnya tidak dicatat sebagai income atau outcome.' : 'Boleh dikosongkan kalau belum ada isinya.'}>
          {(fid) => <MoneyInput id={fid} big value={balance} onChange={setBalance} autoFocus={!!a} />}
        </Field>
        {current < 0 && <p className="hint">Saldo tercatat saat ini {formatRp(current)}.</p>}
        <fieldset className="picker">
          <legend>Warna</legend>
          <div className="swatches">
            {COLORS.map((c) => (
              <label key={c} className={c === color ? 'on' : ''} title={COLOR_NAMES[c]}>
                <input type="radio" name="color" checked={c === color} onChange={() => setColor(c)} aria-label={COLOR_NAMES[c]} />
                <span style={{ background: `var(--c-${c})` }} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="actions">
          {a && <button type="button" className="btn ghost warn" onClick={() => setDeleting(true)}><Trash2 size={16} aria-hidden />Hapus</button>}
          <button className="btn solid grow">Simpan rekening</button>
        </div>
      </form>
      {deleting && a && (
        <ConfirmDialog title={`Hapus ${a.name}?`} confirm="Hapus rekening" onClose={() => setDeleting(false)} onConfirm={() => {
          if (!attempt(() => remove('accounts', [a.id]))) return
          toast(`Rekening ${a.name} dihapus`, { action: { label: 'Urungkan', run: () => attempt(() => save('accounts', a)) } })
          onClose()
        }}>
          {current !== 0 && <p>Saldonya <b>{formatRp(current)}</b> tidak lagi dihitung di total. Kalau dananya sudah kamu pindahkan, catat dulu lewat Pindah dana.</p>}
          <p>Riwayat transaksinya tetap ada di Income dan Outcome.</p>
        </ConfirmDialog>
      )}
    </Dialog>
  )
}
