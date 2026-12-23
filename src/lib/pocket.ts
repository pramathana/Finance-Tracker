import { alive, newestFirst, unknownCategory } from './ledger'
import type { Category, Data } from './types'

export interface Pocket { category: Category; left: number }

/**
 * Dana di satu rekening, dibagi per kategori. Income dan outcome tidak dibedakan: yang dihitung uang yang ada.
 *
 * - Income menambah dana kategorinya. Pindah dana menambah kategori tujuan dan mengurangi kategori asal.
 * - Outcome mengurangi dana kategori yang sama kalau ada di rekening ini. Kalau tidak ada, diambil dari dana
 *   tanpa kategori, lalu dari dana hasil income (misalnya Gaji). Dana yang sengaja disisihkan tidak disentuh.
 *
 * Jumlah semua kategori + `free` selalu sama dengan saldo rekening.
 */
export function pockets(d: Data, accountId: string): { list: Pocket[]; free: number } {
  const left = new Map<string, number>()
  let free = d.accounts.find((a) => a.id === accountId)?.initial ?? 0
  const put = (id: string | undefined, n: number) => { if (id) left.set(id, (left.get(id) ?? 0) + n); else free += n }
  const take = (id: string | undefined, n: number) => { if (id && left.has(id)) left.set(id, left.get(id)! - n); else free -= n }

  for (const t of alive(d.txs).sort((a, b) => newestFirst(b, a))) {
    if (t.type === 'transfer') {
      if (t.accountId === accountId) take(t.fromCategoryId, t.amount)
      if (t.toAccountId === accountId) put(t.categoryId, t.amount)
    } else if (t.accountId === accountId) {
      if (t.type === 'income') put(t.categoryId, t.amount)
      else take(t.categoryId, t.amount)
    }
  }

  // Kategori yang kelewatan berarti sudah memakai uang lain.
  for (const [id, n] of left) if (n < 0) { free += n; left.set(id, 0) }
  const cats = new Map(d.categories.map((c) => [c.id, c]))
  const list = [...left].map(([id, n]) => ({ category: cats.get(id) ?? unknownCategory(id, 'expense'), left: n })).sort((a, b) => b.left - a.left)
  for (const p of list) {
    if (free >= 0) break
    if (p.category.kind !== 'income') continue
    const n = Math.min(p.left, -free)
    p.left -= n
    free += n
  }
  // Dana hasil income yang sudah habis tidak perlu ditampilkan; yang disisihkan tetap tampil walau nol.
  return { list: list.filter((p) => p.left > 0 || p.category.kind !== 'income').sort((a, b) => b.left - a.left), free }
}
