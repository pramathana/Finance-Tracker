import type { Data, Rec } from './types'

/** JSON dengan kunci dan daftar terurut, supaya dua data yang isinya sama selalu menghasilkan teks yang sama. */
export function canonical(v: unknown): string {
  return JSON.stringify(v, (_k, x) => {
    if (Array.isArray(x)) return x.every((r) => r && typeof r === 'object' && 'id' in r) ? [...x].sort((a, b) => (a.id < b.id ? -1 : 1)) : x
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)))
    return x
  })
}
export const sameData = (a: Data, b: Data) => canonical(a) === canonical(b)

// Cap waktu sama: pilih lewat isi, jadi kedua perangkat memilih pemenang yang sama.
const newer = <T extends { updatedAt: number }>(a: T, b: T) =>
  a.updatedAt !== b.updatedAt ? (a.updatedAt > b.updatedAt ? a : b) : canonical(a) >= canonical(b) ? a : b

function mergeList<T extends Rec>(a: T[], b: T[]): T[] {
  const out = new Map(a.map((r) => [r.id, r]))
  for (const r of b) {
    const mine = out.get(r.id)
    out.set(r.id, mine ? newer(mine, r) : r)
  }
  return [...out.values()]
}

/** Gabungkan dua salinan data: per catatan, versi yang terakhir diubah menang. */
export const mergeData = (a: Data, b: Data): Data => ({
  version: 1,
  accounts: mergeList(a.accounts, b.accounts),
  categories: mergeList(a.categories, b.categories),
  txs: mergeList(a.txs, b.txs),
  plans: mergeList(a.plans, b.plans),
  profile: newer(a.profile, b.profile),
})
