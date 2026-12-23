import { isValidISO } from './dates'
import { alive, newestFirst } from './ledger'
import { mergeData } from './merge'
import type { Account, Category, ColorKey, Data, Plan, Rec, Tx } from './types'

const COLORS: ColorKey[] = ['yellow', 'blue', 'orange', 'aqua', 'violet', 'green', 'magenta', 'red']
type Raw = Record<string, unknown>

const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v)
const fail = (what: string): never => { throw new Error(`Isi file tidak valid: ${what}.`) }
const str = (r: Raw, k: string) => (typeof r[k] === 'string' ? (r[k] as string) : fail(`"${k}" harus teks`))
const num = (r: Raw, k: string) => (Number.isSafeInteger(r[k]) ? (r[k] as number) : fail(`"${k}" harus angka bulat`))
const rows = (r: Raw, k: string): Raw[] =>
  Array.isArray(r[k]) && (r[k] as unknown[]).every(isObj) ? (r[k] as Raw[]) : fail(`daftar "${k}" tidak ada`)
const base = (r: Raw): Rec => ({
  id: str(r, 'id') || fail('ada catatan tanpa id'),
  updatedAt: num(r, 'updatedAt'),
  ...(r.deletedAt ? { deletedAt: num(r, 'deletedAt') } : {}),
})

/** Membaca JSON cadangan atau isi repo. Melempar galat berbahasa Indonesia kalau formatnya salah. */
export function parseBackup(text: string): Data {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('File ini bukan cadangan Finance Tracker (bukan JSON).') }
  if (!isObj(raw) || raw.version !== 1) throw new Error('File ini bukan cadangan Finance Tracker.')

  const accounts = rows(raw, 'accounts').map((r): Account => ({
    ...base(r), name: str(r, 'name'), initial: num(r, 'initial'), order: num(r, 'order'),
    color: COLORS.includes(r.color as ColorKey) ? (r.color as ColorKey) : 'blue',
    ...(Array.isArray(r.hidden) && r.hidden.length ? { hidden: r.hidden.filter((x) => typeof x === 'string') } : {}),
  }))
  const categories = rows(raw, 'categories').map((r): Category => ({
    ...base(r), name: str(r, 'name'), icon: str(r, 'icon'), order: num(r, 'order'),
    kind: r.kind === 'income' || r.kind === 'expense' ? r.kind : fail('jenis kategori'),
  }))
  const txs = rows(raw, 'txs').map((r): Tx => {
    const type = r.type === 'income' || r.type === 'expense' || r.type === 'transfer' ? r.type : fail('jenis transaksi')
    const date = str(r, 'date'), amount = num(r, 'amount')
    if (!isValidISO(date)) fail(`tanggal "${date}"`)
    if (amount <= 0) fail('nominal harus lebih dari 0')
    return {
      ...base(r), type, amount, date, accountId: str(r, 'accountId'), note: str(r, 'note'), createdAt: num(r, 'createdAt'),
      ...(type === 'transfer' ? { toAccountId: str(r, 'toAccountId'), ...(r.categoryId ? { categoryId: str(r, 'categoryId') } : {}), ...(r.fromCategoryId ? { fromCategoryId: str(r, 'fromCategoryId') } : {}) } : { categoryId: str(r, 'categoryId') }),
    }
  })
  // Data dari versi sebelum ada rencana belum punya daftar ini.
  const plans = (raw.plans === undefined ? [] : rows(raw, 'plans')).map((r): Plan => {
    const type = r.type === 'income' || r.type === 'expense' ? r.type : fail('jenis rencana')
    const date = str(r, 'date'), amount = num(r, 'amount')
    if (!isValidISO(date)) fail(`tanggal rencana "${date}"`)
    if (amount <= 0) fail('nominal rencana harus lebih dari 0')
    return {
      ...base(r), type, amount, date, note: str(r, 'note'), createdAt: num(r, 'createdAt'),
      ...(r.accountId ? { accountId: str(r, 'accountId') } : {}), ...(r.categoryId ? { categoryId: str(r, 'categoryId') } : {}),
    }
  })
  const p = isObj(raw.profile) ? raw.profile : fail('profil tidak ada')
  const avatar = typeof p.avatar === 'string' && p.avatar.startsWith('data:image/') ? p.avatar : undefined
  return { version: 1, accounts, categories, txs, plans, profile: { name: str(p, 'name'), updatedAt: num(p, 'updatedAt'), ...(avatar ? { avatar } : {}) } }
}

/**
 * Pulihkan cadangan. Catatan yang dipulihkan dicap `now` supaya tetap menang saat disinkronkan.
 * merge: tambahkan yang belum ada atau sudah terhapus. replace: isi cadangan menggantikan semuanya.
 */
export function applyImport(current: Data, backup: Data, mode: 'merge' | 'replace', now: number): Data {
  const list = <T extends Rec>(cur: T[], bak: T[]): T[] => {
    const incoming = new Map(alive(bak).map((r) => [r.id, r]))
    const kept = cur.map((r) => {
      const b = incoming.get(r.id)
      incoming.delete(r.id)
      if (mode === 'replace') return b ? { ...b, updatedAt: now } : r.deletedAt ? r : { ...r, deletedAt: now, updatedAt: now }
      return b && (r.deletedAt || b.updatedAt > r.updatedAt) ? { ...b, updatedAt: now } : r
    })
    return [...kept, ...[...incoming.values()].map((r) => ({ ...r, updatedAt: now }))]
  }
  const txs = list(current.txs, backup.txs)
  // Rencana yang sudah menjadi transaksi jangan muncul lagi sebagai rencana.
  const done = new Set(alive(txs).map((t) => t.id))
  return {
    version: 1,
    accounts: list(current.accounts, backup.accounts),
    categories: list(current.categories, backup.categories),
    txs,
    plans: list(current.plans, backup.plans.filter((p) => !done.has(p.id))),
    profile: mode === 'replace' ? { ...backup.profile, updatedAt: now } : mergeData(current, backup).profile,
  }
}

// Teks yang diawali = + - @ dianggap rumus oleh Excel, jadi diberi tanda petik di depan.
const cell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** CSV dengan pemisah titik koma, sesuai Excel berbahasa Indonesia. */
export function toCSV(d: Data): string {
  const acc = new Map(d.accounts.map((a) => [a.id, a.name])), cat = new Map(d.categories.map((c) => [c.id, c.name]))
  const label = { income: 'Income', expense: 'Outcome', transfer: 'Pindah dana' }
  const lines = alive(d.txs).sort(newestFirst).map((t) => [
    t.date, label[t.type], cell(cat.get(t.categoryId ?? '') ?? ''), cell(acc.get(t.accountId) ?? ''),
    cell(acc.get(t.toAccountId ?? '') ?? ''), String(t.amount), cell(t.note),
  ].join(';'))
  return '\uFEFF' + ['Tanggal;Jenis;Kategori;Rekening;Ke rekening;Nominal;Catatan', ...lines].join('\r\n')
}
