import { accountBalances, alive, newestFirst, unknownCategory } from './ledger'
import type { Category, Data } from './types'

export interface Pocket { category: Category; put: number; used: number; left: number }

/**
 * Uang di satu rekening yang disisihkan per kategori lewat pindah dana.
 * Terisi saat dana dipindah ke sini untuk kategori itu; berkurang saat dipakai (outcome kategori yang sama dari
 * rekening ini) atau dipindah lagi untuk kategori yang sama. Outcome sebelum pertama kali diisi tidak dihitung,
 * karena waktu itu uangnya belum dibagi.
 */
export function pockets(d: Data, accountId: string): { list: Pocket[]; free: number } {
  const byId = new Map<string, { put: number; used: number }>()
  for (const t of alive(d.txs).sort((a, b) => newestFirst(b, a))) {
    if (!t.categoryId || t.type === 'income') continue
    const p = byId.get(t.categoryId)
    if (t.type === 'transfer' && t.toAccountId === accountId) byId.set(t.categoryId, { put: (p?.put ?? 0) + t.amount, used: p?.used ?? 0 })
    else if (p && t.accountId === accountId) p.used += t.amount
  }
  const cats = new Map(d.categories.map((c) => [c.id, c]))
  const list = [...byId]
    .map(([id, p]) => ({ category: cats.get(id) ?? unknownCategory(id, 'expense'), ...p, left: p.put - p.used }))
    .sort((a, b) => b.left - a.left)
  // Kategori yang kelewatan sudah memakan uang yang belum dibagi, jadi hanya sisa positif yang dikurangkan.
  return { list, free: (accountBalances(d).get(accountId) ?? 0) - list.reduce((s, p) => s + Math.max(0, p.left), 0) }
}
