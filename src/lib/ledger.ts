import { addMonths, monthKey } from './dates'
import type { Category, Data, Kind, Rec, Tx } from './types'

export const alive = <T extends Rec>(list: T[]) => list.filter((r) => !r.deletedAt)
export const ordered = <T extends Rec & { order: number }>(list: T[]) =>
  alive(list).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))

/** Terbaru dulu: menurut tanggal, lalu waktu dicatat. */
export const newestFirst = (a: Tx, b: Tx) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt

/** Pengaruh satu transaksi terhadap saldo satu rekening. */
export function effectOn(t: Tx, accountId: string): number {
  let n = 0
  if (t.accountId === accountId) n += t.type === 'income' ? t.amount : -t.amount
  if (t.type === 'transfer' && t.toAccountId === accountId) n += t.amount
  return n
}

export function accountBalances(d: Data): Map<string, number> {
  const out = new Map(d.accounts.map((a) => [a.id, a.initial]))
  const add = (id: string, n: number) => out.set(id, (out.get(id) ?? 0) + n)
  for (const t of alive(d.txs)) {
    add(t.accountId, t.type === 'income' ? t.amount : -t.amount)
    if (t.type === 'transfer' && t.toAccountId) add(t.toAccountId, t.amount)
  }
  return out
}

export function totalBalance(d: Data): number {
  const b = accountBalances(d)
  return alive(d.accounts).reduce((s, a) => s + (b.get(a.id) ?? 0), 0)
}

const inPeriod = (t: Tx, month: string | null) => !month || monthKey(t.date) === month

/** month null = semua waktu. */
export function summarize(d: Data, month: string | null) {
  let income = 0, expense = 0
  for (const t of alive(d.txs)) {
    if (!inPeriod(t, month)) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense, net: income - expense }
}

/** accountId diisi = hanya transaksi di rekening itu. */
export function byCategory(d: Data, kind: Kind, month: string | null, accountId?: string) {
  const totals = new Map<string, number>()
  for (const t of alive(d.txs)) {
    if (t.type === kind && t.categoryId && inPeriod(t, month) && (!accountId || t.accountId === accountId)) totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount)
  }
  const cats = new Map(d.categories.map((c) => [c.id, c]))
  return [...totals]
    .map(([id, total]) => ({ category: cats.get(id) ?? unknownCategory(id, kind), total }))
    .sort((a, b) => b.total - a.total)
}

/** Dari mana saldo satu rekening berasal: saldo awal + income - outcome + dana masuk - dana keluar. */
export function accountSummary(d: Data, accountId: string) {
  const s = { initial: d.accounts.find((a) => a.id === accountId)?.initial ?? 0, income: 0, expense: 0, transferIn: 0, transferOut: 0 }
  for (const t of alive(d.txs)) {
    if (t.type === 'transfer') {
      if (t.accountId === accountId) s.transferOut += t.amount
      if (t.toAccountId === accountId) s.transferIn += t.amount
    } else if (t.accountId === accountId) s[t.type] += t.amount
  }
  return { ...s, balance: s.initial + s.income - s.expense + s.transferIn - s.transferOut }
}

export const unknownCategory = (id: string, kind: Kind): Category =>
  ({ id, kind, name: 'Tanpa kategori', icon: 'dots', order: 999, updatedAt: 0 })

export function monthlySeries(d: Data, endMonth: string, count: number) {
  const rows = Array.from({ length: count }, (_, i) => ({ month: addMonths(endMonth, i - count + 1), income: 0, expense: 0 }))
  const index = new Map(rows.map((r) => [r.month, r]))
  for (const t of alive(d.txs)) {
    const row = index.get(monthKey(t.date))
    if (row && t.type !== 'transfer') row[t.type] += t.amount
  }
  return rows
}
