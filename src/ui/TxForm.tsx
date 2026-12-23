import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, CalendarClock, Plus, Trash2 } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { isValidISO, todayISO } from '../lib/dates'
import { accountBalances, effectOn, ordered } from '../lib/ledger'
import { formatRp, groupDigits, MAX_AMOUNT, parseAmount } from '../lib/money'
import { actualDate } from '../lib/plan'
import { categoryGroups, nameKey, pockets } from '../lib/pocket'
import type { Account, Category, Kind, Plan, Tx, TxType } from '../lib/types'
import { newId, realizePlans, remove, restorePlans, save, setHiddenPockets, setSettings, useData, useSettings } from '../store'
import { CATEGORY_ICONS, CategoryIcon } from './icons'
import { attempt, Dialog, Dot, Field, MoneyInput, Segmented, toast, useMoney, useToday } from './kit'

export const TYPE_LABEL: Record<TxType, string> = { income: 'Income', expense: 'Outcome', transfer: 'Pindah dana' }
const QUICK: Record<Kind, number[]> = { expense: [10_000, 20_000, 50_000, 100_000], income: [100_000, 500_000, 1_000_000, 5_000_000] }
const quickLabel = (n: number) => (n >= 1e6 ? `+${n / 1e6} jt` : `+${n / 1e3} rb`)

export function removeTx(t: Tx): void {
  if (attempt(() => remove('txs', [t.id]))) {
    toast(`${TYPE_LABEL[t.type]} dihapus`, { action: { label: 'Urungkan', run: () => attempt(() => save('txs', t)) } })
  }
}

function AccountPicker({ label, value, onChange, include, error }: {
  label: string; value: string; onChange: (id: string) => void; include?: string; error?: string
}) {
  const data = useData(), money = useMoney(), name = useId()
  const balances = accountBalances(data)
  // Rekening yang sudah dihapus tetap muncul saat mengubah transaksi lamanya.
  const list = ordered(data.accounts)
  const old = include && !list.some((a) => a.id === include) ? data.accounts.find((a) => a.id === include) : undefined
  const all: Account[] = old ? [...list, old] : list
  return (
    <fieldset className="picker">
      <legend>{label}</legend>
      <div className="account-chips">
        {all.map((a) => (
          <label key={a.id} className={`account-chip ${a.id === value ? 'on' : ''}`}>
            <input type="radio" name={name} checked={a.id === value} onChange={() => onChange(a.id)} />
            <Dot color={a.color} /><span><b>{a.name}</b><small>{money.full(balances.get(a.id) ?? 0)}</small></span>
          </label>
        ))}
      </div>
      {!all.length && <p className="hint">Belum ada rekening. Tambahkan dulu di Dashboard.</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </fieldset>
  )
}

function CategoryPicker({ kind, value, onChange, error }: { kind: Kind; value: string; onChange: (id: string) => void; error?: string }) {
  const data = useData(), name = useId()
  const [adding, setAdding] = useState(false)
  const list = ordered(data.categories.filter((c) => c.kind === kind))
  const old = value && !list.some((c) => c.id === value) ? data.categories.find((c) => c.id === value) : undefined
  return (
    <fieldset className="picker">
      <legend>Kategori</legend>
      <div className="category-chips">
        {(old ? [...list, old] : list).map((c) => (
          <label key={c.id} className={`category-chip ${c.id === value ? 'on' : ''}`}>
            <input type="radio" name={name} checked={c.id === value} onChange={() => onChange(c.id)} />
            <CategoryIcon icon={c.icon} size={16} />{c.name}
          </label>
        ))}
        <button type="button" className="category-chip add" onClick={() => setAdding(true)}><Plus size={16} aria-hidden />Kategori baru</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {adding && <CategoryDialog kind={kind} onClose={() => setAdding(false)} onSaved={onChange} />}
    </fieldset>
  )
}

/** Dana per kategori di dalam satu rekening. `create`: boleh membuat kategori baru di rekening itu. */
function PocketPicker({ label, accountId, value, onChange, create, error }: {
  label: string; accountId: string; value: string; onChange: (id: string) => void; create?: boolean; error?: string
}) {
  const data = useData(), money = useMoney(), name = useId()
  const [adding, setAdding] = useState(false)
  const { list, free } = pockets(data, accountId)
  // Kategori yang baru dibuat belum punya uang di sini, tapi harus langsung terlihat terpilih.
  const extra = value && !list.some((p) => p.category.id === value) ? data.categories.find((c) => c.id === value) : undefined
  // Sebagai sumber, dana kosong tidak ada gunanya ditawarkan.
  const offered = create ? list : list.filter((p) => p.left > 0 || p.category.id === value)
  const showFree = create || !value || free > 0 || !offered.length
  const options = [...offered.map((p) => ({ id: p.category.id, name: p.category.name, amount: p.left })), ...(extra ? [{ id: extra.id, name: extra.name, amount: 0 }] : []), ...(showFree ? [{ id: '', name: 'Tanpa kategori', amount: free }] : [])]
  return (
    <fieldset className="picker">
      <legend>{label}</legend>
      <div className="account-chips">
        {options.map((o) => (
          <label key={o.id} className={`account-chip ${o.id === value ? 'on' : ''}`}>
            <input type="radio" name={name} checked={o.id === value} onChange={() => onChange(o.id)} />
            <span><b>{o.name}</b><small>{money.full(o.amount)}</small></span>
          </label>
        ))}
        {create && <button type="button" className="account-chip add" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /><b>Kategori baru</b></button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {adding && <CategoryDialog kind="expense" reuse={ordered(data.categories.filter((c) => c.kind === 'expense' && !options.some((o) => nameKey(o.name) === nameKey(c.name))))} onClose={() => setAdding(false)} onSaved={onChange} />}
    </fieldset>
  )
}

/** reuse: kategori yang sudah ada dan bisa langsung dipakai, supaya tidak tercipta dua kategori bernama sama. */
export function CategoryDialog({ kind, category, onClose, onSaved, footer, reuse }: {
  kind: Kind; category?: Category; onClose: () => void; onSaved?: (id: string) => void; footer?: ReactNode; reuse?: Category[]
}) {
  const data = useData()
  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState(category?.icon ?? 'dots')
  const [error, setError] = useState('')
  const submit = () => {
    const clean = name.trim()
    const same = ordered(data.categories).find((c) => (reuse || c.kind === kind) && c.id !== category?.id && nameKey(c.name) === nameKey(clean))
    if (!clean) return setError('Beri nama kategorinya.')
    if (same && reuse) { onSaved?.(same.id); return onClose() }
    if (same) return setError(`Kategori "${clean}" sudah ada.`)
    const id = category?.id ?? newId()
    const order = category?.order ?? Math.max(0, ...data.categories.map((c) => c.order)) + 1
    if (attempt(() => save('categories', { id, kind, name: clean, icon, order }))) { onSaved?.(id); onClose() }
  }
  return (
    <Dialog title={category ? 'Ubah kategori' : reuse ? 'Kategori baru' : `Kategori ${TYPE_LABEL[kind].toLowerCase()} baru`} onClose={onClose} size="sm">
      {/* Bukan <form>: dialog ini bisa terbuka di dalam form transaksi. */}
      <div className="stack">
        <Field label="Nama" error={error}>
          {(id) => <input id={id} className="input" value={name} maxLength={40} data-autofocus={!category || undefined} onChange={(e) => { setName(e.target.value); setError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit() } }} />}
        </Field>
        {!!reuse?.length && !name && (
          <div className="field">
            <span className="label">Atau pakai yang sudah ada</span>
            <div className="category-chips">
              {reuse.map((c) => <button key={c.id} type="button" className="category-chip" onClick={() => { onSaved?.(c.id); onClose() }}><CategoryIcon icon={c.icon} size={16} />{c.name}</button>)}
            </div>
          </div>
        )}
        {(!reuse || name) && <div className="icon-grid" role="group" aria-label="Ikon">
          {Object.keys(CATEGORY_ICONS).map((k) => (
            <button key={k} type="button" className={`icon-btn ${k === icon ? 'on' : ''}`} aria-label={`Ikon ${k}`} aria-pressed={k === icon} onClick={() => setIcon(k)}><CategoryIcon icon={k} /></button>
          ))}
        </div>}
        <div className="actions">
          {footer ?? <button type="button" className="btn ghost" onClick={onClose}>Batal</button>}
          <button type="button" className="btn solid grow" onClick={submit}>Simpan kategori</button>
        </div>
      </div>
    </Dialog>
  )
}

function DateField({ value, onChange, error, future }: { value: string; onChange: (v: string) => void; error?: string; future?: boolean }) {
  return (
    <Field label="Tanggal" error={error}>
      {(id) => <input id={id} type="date" className="input" value={value} max={future ? undefined : todayISO()} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  )
}
const dateError = (d: string) => (!isValidISO(d) ? 'Isi tanggalnya.' : d > todayISO() ? 'Tanggalnya belum terjadi.' : '')
const amountError = 'Isi nominalnya, misalnya 25.000 atau 25rb.'

/** Form income atau outcome: catatan baru, mengubah transaksi (`tx`), atau mengubah rencana (`plan`). */
export function EntryForm({ kind, tx, plan, accountId, onDone, footer }: {
  kind: Kind; tx?: Tx; plan?: Plan; accountId?: string; onDone?: () => void; footer?: ReactNode
}) {
  const from = tx ?? plan
  const data = useData(), { lastAccountId } = useSettings()
  const usable = ordered(data.accounts)
  const amountRef = useRef<HTMLInputElement>(null)
  const savedAt = useRef(0)
  const money = useMoney()
  const [amount, setAmount] = useState(from ? groupDigits(String(from.amount)) : '')
  const [category, setCategory] = useState(from?.categoryId ?? '')
  const [picked, setPicked] = useState(from?.accountId ?? accountId ?? lastAccountId ?? '')
  const today = useToday()
  // Kosong berarti hari ini, supaya form yang dibiarkan terbuka semalaman tidak memakai tanggal kemarin.
  const [pickedDate, setDate] = useState(from?.date ?? '')
  const date = pickedDate || today
  const [note, setNote] = useState(from?.note ?? '')
  // Rencana hanya butuh nominal dan tanggal, jadi pesan kesalahannya dibedakan.
  const [tried, setTried] = useState<'save' | 'plan' | null>(null)

  const account = tx?.accountId === picked || usable.some((a) => a.id === picked) ? picked : ''
  const categoryAlive = tx?.categoryId === category || ordered(data.categories).some((c) => c.id === category)
  const value = parseAmount(amount)
  const errors = {
    amount: value ? '' : amountError,
    category: categoryAlive ? '' : 'Pilih kategorinya.',
    account: account ? '' : kind === 'income' ? 'Pilih rekening tempat dananya masuk.' : 'Pilih rekening yang dipakai membayar.',
    date: !isValidISO(date) ? 'Isi tanggalnya.' : date <= today || plan ? '' : tx ? 'Tanggalnya belum terjadi.' : 'Tanggalnya belum tiba. Tekan Jadikan rencana, atau ubah tanggalnya.',
  }
  const shown = { amount: tried ? errors.amount : '', date: tried === 'save' || (tried && !isValidISO(date)) ? errors.date : '', category: tried === 'save' ? errors.category : '', account: tried === 'save' ? errors.account : '' }
  const after = (accountBalances(data).get(account) ?? 0) - (tx ? effectOn(tx, account) : 0) - (value ?? 0)
  const accountName = data.accounts.find((a) => a.id === account)?.name

  const finish = () => {
    savedAt.current = Date.now()
    if (onDone) return onDone()
    // Siap untuk catatan berikutnya: rekening dan tanggal biasanya sama.
    setAmount(''); setNote(''); setCategory(''); setTried(null)
    if (date > today) setDate('') // tanggal rencana jangan terbawa ke catatan berikutnya
    amountRef.current?.focus()
  }

  const submitPlan = () => {
    if (Date.now() - savedAt.current < 600) return
    setTried('plan')
    if (errors.amount) return amountRef.current?.focus()
    if (!isValidISO(date)) return
    const rec: Plan = {
      id: plan?.id ?? newId(), type: kind, amount: value!, date, note: note.trim(), createdAt: plan?.createdAt ?? Date.now(), updatedAt: 0,
      ...(account ? { accountId: account } : {}), ...(category ? { categoryId: category } : {}),
    }
    if (!attempt(() => save('plans', rec))) return
    toast(plan ? 'Rencana diperbarui' : `Rencana ${formatRp(value!)} ada di halaman ${TYPE_LABEL[kind]}`, {
      action: { label: 'Urungkan', run: () => attempt(() => (plan ? save('plans', plan) : remove('plans', [rec.id]))) },
    })
    finish()
  }

  const submit = () => {
    if (Date.now() - savedAt.current < 600) return // klik ganda pada tombol simpan
    setTried('save')
    if (Object.values(errors).some(Boolean)) { if (errors.amount) amountRef.current?.focus(); return }
    const rec: Tx = {
      id: from?.id ?? newId(), type: kind, amount: value!, date: plan ? actualDate(date, today) : date, accountId: account, categoryId: category,
      note: note.trim(), createdAt: tx?.createdAt ?? Date.now(), updatedAt: 0,
    }
    if (!attempt(() => { if (plan) realizePlans([rec]); else save('txs', rec); setSettings({ lastAccountId: account }) })) return
    toast(`${TYPE_LABEL[kind]} ${formatRp(value!)} tersimpan`, {
      action: { label: 'Urungkan', run: () => attempt(() => (plan ? restorePlans([plan]) : tx ? save('txs', tx) : remove('txs', [rec.id]))) },
    })
    finish()
  }

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
      <Field label="Nominal" error={shown.amount}
        hint={kind === 'expense' && value && account && after < 0 ? `Saldo ${accountName} akan minus ${money.full(-after)}.` : undefined}>
        {(id) => <MoneyInput ref={amountRef} id={id} big value={amount} onChange={setAmount} invalid={!!shown.amount} autoFocus={!!onDone && !from} />}
      </Field>
      <div className="quick">
        {QUICK[kind].map((n) => (
          <button key={n} type="button" className="chip" onClick={() => setAmount(groupDigits(String(Math.min(MAX_AMOUNT, (parseAmount(amount) ?? 0) + n))))}>{quickLabel(n)}</button>
        ))}
      </div>
      <CategoryPicker kind={kind} value={category} onChange={setCategory} error={shown.category} />
      <AccountPicker label={kind === 'income' ? 'Masuk ke rekening' : 'Dibayar dari'} value={account} onChange={setPicked} include={tx?.accountId} error={shown.account} />
      <div className="two">
        <DateField value={date} onChange={setDate} error={shown.date} future={!tx} />
        <Field label="Catatan (opsional)">
          {(id) => <input id={id} className="input" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'income' ? 'Gaji Desember' : 'Kopi sama teman'} />}
        </Field>
      </div>
      <div className="actions">
        {footer}
        {!tx && <button type="button" className="btn soft" onClick={submitPlan}><CalendarClock size={16} aria-hidden />{plan ? 'Simpan rencana' : 'Jadikan rencana'}</button>}
        <button className="btn solid grow">{tx ? 'Simpan perubahan' : `Simpan ${TYPE_LABEL[kind].toLowerCase()}`}</button>
      </div>
    </form>
  )
}

export function TransferForm({ tx, accountId, onDone, footer }: { tx?: Tx; accountId?: string; onDone: () => void; footer?: ReactNode }) {
  const data = useData(), money = useMoney()
  const [amount, setAmount] = useState(tx ? groupDigits(String(tx.amount)) : '')
  const [fee, setFee] = useState('')
  /** Pilihan awal: dana tanpa kategori kalau ada, selain itu kategori yang dananya paling banyak. */
  const firstPocket = (id: string) => { const p = pockets(data, id); return p.free > 0 ? '' : p.list[0]?.category.id ?? '' }
  const same = (id?: string) => (id ? categoryGroups(data)(id).id : '')
  const [from, setFrom] = useState(tx?.accountId ?? accountId ?? '')
  const [fromCategory, setFromCategory] = useState(tx ? same(tx.fromCategoryId) : from && firstPocket(from))
  const [to, setTo] = useState(tx?.toAccountId ?? '')
  const [category, setCategory] = useState(same(tx?.categoryId))
  const [date, setDate] = useState(tx?.date ?? todayISO())
  const [note, setNote] = useState(tx?.note ?? '')
  const [tried, setTried] = useState(false)
  const value = parseAmount(amount), feeValue = parseAmount(fee)
  const errors = {
    amount: value ? '' : amountError,
    fee: /^0*$/.test(fee) || feeValue ? '' : 'Tulis biaya admin dengan angka, atau kosongkan.',
    from: from ? '' : 'Pilih rekening asal.',
    to: to ? '' : 'Pilih rekening tujuan.',
    category: from && from === to && category === fromCategory ? 'Rekeningnya sama, jadi pilih kategori yang berbeda.' : '',
    date: dateError(date),
  }
  const source = from ? pockets(data, from) : null
  // Saat mengubah transaksi lama, dananya sudah terlanjur berpindah, jadi batasnya tidak bisa dibandingkan.
  const available = tx || !source ? null : fromCategory ? source.list.find((p) => p.category.id === fromCategory)?.left ?? 0 : source.free
  const catName = (id: string) => data.categories.find((c) => c.id === id)?.name ?? 'tanpa kategori'
  const nameOf = (id: string) => data.accounts.find((a) => a.id === id)?.name ?? ''
  const after = (accountBalances(data).get(from) ?? 0) - (tx ? effectOn(tx, from) : 0) - (value ?? 0) - (feeValue ?? 0)

  const submit = () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    const now = Date.now()
    const rec: Tx = {
      id: tx?.id ?? newId(), type: 'transfer', amount: value!, date, accountId: from, toAccountId: to, ...(category ? { categoryId: category } : {}), ...(fromCategory ? { fromCategoryId: fromCategory } : {}),
      note: note.trim(), createdAt: tx?.createdAt ?? now, updatedAt: 0,
    }
    const feeTx: Tx | null = feeValue ? {
      id: newId(), type: 'expense', amount: feeValue, date, accountId: from, categoryId: 'cat-admin',
      note: `Pindah dana ${nameOf(from)} ke ${nameOf(to)}`, createdAt: now - 1, updatedAt: 0,
    } : null
    // Kategori yang pernah dihapus dari rekening tujuan dan sekarang diisi lagi ditampilkan seterusnya.
    const shown = nameKey(catName(category))
    if (!attempt(() => { save('txs', rec); if (feeTx) save('txs', feeTx); if (category) setHiddenPockets(to, (keys) => keys.filter((k) => k !== shown)) })) return
    toast(from === to ? `${formatRp(value!)} digeser ke ${catName(category)} di ${nameOf(to)}` : `${formatRp(value!)} pindah dari ${nameOf(from)} ke ${nameOf(to)}`, {
      action: { label: 'Urungkan', run: () => attempt(() => (tx ? save('txs', tx) : remove('txs', [rec.id, ...(feeTx ? [feeTx.id] : [])]))) },
    })
    onDone()
  }

  const noteField = (
    <Field label="Catatan (opsional)">
      {(id) => <input id={id} className="input" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder="Top up buat ongkos" />}
    </Field>
  )
  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
      <Field label="Nominal" error={tried ? errors.amount : ''} hint={value && from && from !== to && after < 0 ? `Saldo ${nameOf(from)} akan minus ${money.full(-after)}.`
        : value && available !== null && value > available ? `Dana ${catName(fromCategory)} di ${nameOf(from)} hanya ${money.full(available)}. Sisanya diambil dari dana lain.` : undefined}>
        {(id) => <MoneyInput id={id} big value={amount} onChange={setAmount} invalid={tried && !!errors.amount} autoFocus={!tx} />}
      </Field>
      <AccountPicker label="Dari" value={from} onChange={(id) => { setFrom(id); setFromCategory(firstPocket(id)) }} include={tx?.accountId} error={tried ? errors.from : ''} />
      {source && (source.list.length > 0 || fromCategory) && <PocketPicker label={`Ambil dari dana di ${nameOf(from)}`} accountId={from} value={fromCategory} onChange={setFromCategory} />}
      <AccountPicker label="Ke" value={to} onChange={(id) => { setTo(id); setCategory('') }} include={tx?.toAccountId} error={tried ? errors.to : ''} />
      {to && <PocketPicker label={`Masuk ke dana di ${nameOf(to)}`} accountId={to} value={category} onChange={setCategory} create error={tried ? errors.category : ''} />}
      <div className="two">
        <DateField value={date} onChange={setDate} error={tried ? errors.date : ''} />
        {tx ? noteField : (
          <Field label="Biaya admin (opsional)" error={tried ? errors.fee : ''} hint="Dicatat sebagai outcome.">
            {(id) => <MoneyInput id={id} value={fee} onChange={setFee} />}
          </Field>
        )}
      </div>
      {!tx && noteField}
      <div className="actions">{footer}<button className="btn solid grow">{tx ? 'Simpan perubahan' : 'Pindahkan dana'}</button></div>
    </form>
  )
}

/** Dialog catat baru (bisa ganti jenis) atau ubah transaksi (jenis tetap). */
export function TxDialog({ type: initial, tx, accountId, onClose }: { type: TxType; tx?: Tx; accountId?: string; onClose: () => void }) {
  const [type, setType] = useState<TxType>(initial)
  const del = tx && <button type="button" className="btn ghost warn" onClick={() => { removeTx(tx); onClose() }}><Trash2 size={16} aria-hidden />Hapus</button>
  return (
    <Dialog title={tx ? `Ubah ${TYPE_LABEL[type].toLowerCase()}` : 'Catat transaksi'} onClose={onClose}>
      {!tx && (
        <Segmented label="Jenis transaksi" value={type} onChange={setType} options={[
          { value: 'expense', label: 'Outcome', icon: <ArrowUpRight size={16} aria-hidden /> },
          { value: 'income', label: 'Income', icon: <ArrowDownLeft size={16} aria-hidden /> },
          { value: 'transfer', label: 'Pindah dana', icon: <ArrowLeftRight size={16} aria-hidden /> },
        ]} />
      )}
      {type === 'transfer'
        ? <TransferForm tx={tx} accountId={accountId} onDone={onClose} footer={del} />
        : <EntryForm key={type} kind={type} tx={tx} accountId={accountId} onDone={onClose} footer={del} />}
    </Dialog>
  )
}

/** Mengubah rencana, atau melengkapinya lalu menyimpannya sebagai transaksi. */
export function PlanDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const del = () => {
    if (attempt(() => remove('plans', [plan.id]))) toast('Rencana dihapus', { action: { label: 'Urungkan', run: () => attempt(() => save('plans', plan)) } })
    onClose()
  }
  return (
    <Dialog title={`Rencana ${TYPE_LABEL[plan.type].toLowerCase()}`} onClose={onClose}>
      <EntryForm kind={plan.type} plan={plan} onDone={onClose} footer={<button type="button" className="btn ghost warn" onClick={del}><Trash2 size={16} aria-hidden />Hapus</button>} />
    </Dialog>
  )
}
