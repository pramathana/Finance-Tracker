import { alive, newestFirst, unknownCategory } from './ledger'
import type { Category, Data } from './types'

export interface Pocket { category: Category; left: number }

export const nameKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ')

/**
 * Kategori bernama sama dianggap satu dana, walau yang satu dari income dan yang lain dari outcome.
 * Mengembalikan fungsi id -> kategori yang mewakilinya (yang masih ada didahulukan, lalu kategori outcome).
 */
export function categoryGroups(d: Data): (id: string) => Category {
  const best = new Map<string, Category>(), byId = new Map(d.categories.map((c) => [c.id, c]))
  const rank = (c: Category) => (c.deletedAt ? 2 : 0) + (c.kind === 'expense' ? 0 : 1)
  for (const c of [...d.categories].sort((a, b) => rank(a) - rank(b) || a.order - b.order || (a.id < b.id ? -1 : 1))) {
    if (!best.has(nameKey(c.name))) best.set(nameKey(c.name), c)
  }
  return (id) => { const c = byId.get(id); return c ? best.get(nameKey(c.name))! : unknownCategory(id, 'expense') }
}

/**
 * Dana di satu rekening, dibagi per kategori. Income dan outcome tidak dibedakan: yang dihitung uang yang ada.
 *
 * - Income menambah dana kategorinya. Pindah dana menambah kategori tujuan dan mengurangi kategori asal.
 * - Outcome mengurangi dana kategori yang sama kalau ada di rekening ini. Kalau tidak ada, diambil dari dana
 *   tanpa kategori, lalu dari dana hasil income (misalnya Gaji). Dana yang sengaja disisihkan tidak disentuh.
 *
 * Kategori kosong yang dihapus dari rekening ini tidak ikut, dan muncul lagi kalau terisi.
 * Jumlah semua kategori + `free` selalu sama dengan saldo rekening.
 */
export function pockets(d: Data, accountId: string): { list: Pocket[]; free: number } {
  const left = new Map<string, number>(), group = categoryGroups(d), account = d.accounts.find((a) => a.id === accountId)
  let free = account?.initial ?? 0
  const put = (raw: string | undefined, n: number) => { const id = raw && group(raw).id; if (id) left.set(id, (left.get(id) ?? 0) + n); else free += n }
  const take = (raw: string | undefined, n: number) => { const id = raw && group(raw).id; if (id && left.has(id)) left.set(id, left.get(id)! - n); else free -= n }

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
  const list = [...left].map(([id, n]) => ({ category: group(id), left: n })).sort((a, b) => b.left - a.left)
  for (const p of list) {
    if (free >= 0) break
    if (p.category.kind !== 'income') continue
    const n = Math.min(p.left, -free)
    p.left -= n
    free += n
  }
  // Yang sengaja disisihkan tetap tampil walau nol, kecuali sudah dihapus. Dana income yang habis tidak perlu tampil.
  const hidden = new Set(account?.hidden)
  const keep = ({ category: c }: Pocket) => c.kind !== 'income' && !c.deletedAt && !hidden.has(nameKey(c.name))
  return { list: list.filter((p) => p.left > 0 || keep(p)).sort((a, b) => b.left - a.left), free }
}
