import { alive } from './ledger'
import type { Data, Kind, Plan, Tx } from './types'

/**
 * Rencana yang masih menunggu, dari tanggal terdekat. Rencana yang transaksinya sudah ada disembunyikan:
 * itu terjadi kalau satu perangkat menyimpannya sementara perangkat lain masih mengubahnya.
 */
export function pendingPlans(d: Data, kind?: Kind): Plan[] {
  const done = new Set(alive(d.txs).map((t) => t.id))
  return alive(d.plans)
    .filter((p) => (!kind || p.type === kind) && !done.has(p.id))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
}

/** Yang masih perlu diisi sebelum rencana bisa disimpan sebagai transaksi. */
export function missing(p: Pick<Plan, 'categoryId' | 'accountId'>, d: Data): 'kategori' | 'rekening' | null {
  if (!p.categoryId || !alive(d.categories).some((c) => c.id === p.categoryId)) return 'kategori'
  if (!p.accountId || !alive(d.accounts).some((a) => a.id === p.accountId)) return 'rekening'
  return null
}

/** Tanggal yang belum tiba dicatat sebagai hari ini, karena baru terjadi saat disimpan. */
export const actualDate = (date: string, today: string) => (date > today ? today : date)

/**
 * Transaksi dari sebuah rencana, atau null kalau belum lengkap. Id-nya sama dengan rencananya, jadi kalau
 * dua perangkat menyimpannya bersamaan hasilnya tetap satu transaksi.
 */
export function planToTx(p: Plan, d: Data, today: string, now: number): Tx | null {
  if (missing(p, d)) return null
  return {
    id: p.id, type: p.type, amount: p.amount, date: actualDate(p.date, today), accountId: p.accountId!, categoryId: p.categoryId!,
    note: p.note, createdAt: now, updatedAt: 0,
  }
}
