import { describe, expect, it } from 'vitest'
import { parseBackup, toCSV } from './backup'
import { makeDefaults } from './defaults'
import { accountBalances, byCategory, summarize } from './ledger'
import { mergeData, sameData } from './merge'
import { pockets } from './pocket'
import type { Data, Tx } from './types'

let n = 0
const tx = (p: Partial<Tx>): Tx => ({ id: `t${++n}`, type: 'expense', amount: 1, date: '2026-12-10', accountId: 'acc-flip', categoryId: 'cat-transport', note: '', createdAt: n, updatedAt: 1, ...p })
const move = (amount: number, categoryId?: string, p: Partial<Tx> = {}) => tx({ type: 'transfer', amount, accountId: 'acc-bca', toAccountId: 'acc-flip', categoryId, ...p })
const make = (...txs: Tx[]): Data => ({ ...makeDefaults(), txs })
const at = (d: Data, id = 'acc-flip') => { const r = pockets(d, id); return [r.list.map((p) => [p.category.id, p.put, p.used, p.left]), r.free] }

describe('uang per kategori di rekening', () => {
  it('terisi lewat pindah dana dan berkurang saat dipakai', () => {
    const d = make(move(300, 'cat-transport'), move(200, 'cat-belanja'), move(50), tx({ amount: 80 }))
    expect(at(d)).toEqual([[['cat-transport', 300, 80, 220], ['cat-belanja', 200, 0, 200]], 50])
    expect(accountBalances(d).get('acc-flip')).toBe(470)
  })
  it('pindah dana berkategori tetap bukan income atau outcome', () => {
    const d = make(move(300, 'cat-transport'))
    expect([summarize(d, null), byCategory(d, 'expense', null)]).toEqual([{ income: 0, expense: 0, net: 0 }, []])
  })
  it('pemakaian dari rekening lain atau kategori lain tidak mengurangi', () => {
    const d = make(move(300, 'cat-transport'), tx({ amount: 40, accountId: 'acc-bca' }), tx({ amount: 30, categoryId: 'cat-makan' }))
    expect(at(d)).toEqual([[['cat-transport', 300, 0, 300]], -30])
  })
  it('outcome sebelum pertama diisi tidak dihitung', () => {
    const d = make(tx({ amount: 80, date: '2026-12-01' }), move(300, 'cat-transport', { date: '2026-12-05' }), tx({ amount: 10, date: '2026-12-06' }))
    expect(at(d)[0]).toEqual([['cat-transport', 300, 10, 290]])
  })
  it('kelewatan memakan uang yang belum dibagi', () => {
    const d = make(move(100, 'cat-transport'), move(50), tx({ amount: 120 }))
    expect(at(d)).toEqual([[['cat-transport', 100, 120, -20]], 30])
  })
  it('dipindah lagi untuk kategori yang sama: pindah kantong', () => {
    const d = make(move(300, 'cat-transport'), move(100, 'cat-transport', { accountId: 'acc-flip', toAccountId: 'acc-gopay' }))
    expect([at(d)[0], at(d, 'acc-gopay')[0]]).toEqual([[['cat-transport', 300, 100, 200]], [['cat-transport', 100, 0, 100]]])
  })
  it('jumlah semua kategori dan sisanya selalu sama dengan saldo', () => {
    let s = 5
    const int = (k: number) => (s = (s * 16807) % 2147483647) % k
    for (let k = 0; k < 200; k++) {
      const cats = ['cat-transport', 'cat-belanja', undefined], accs = ['acc-flip', 'acc-bca', 'acc-gopay']
      const d = make(...Array.from({ length: 30 }, () => { const f = int(3); return int(2) ? tx({ amount: 1 + int(99), accountId: accs[f], categoryId: cats[int(2)] }) : move(1 + int(99), cats[int(3)], { accountId: accs[f], toAccountId: accs[(f + 1) % 3] }) }))
      for (const a of accs) { const r = pockets(d, a); expect(r.free + r.list.reduce((t, p) => t + Math.max(0, p.left), 0)).toBe(accountBalances(d).get(a)) }
    }
  })
  it('ikut cadangan dan CSV, dan pindah dana lama tanpa kategori tetap terbaca', () => {
    const d = make(move(300, 'cat-transport'), move(5))
    expect(sameData(parseBackup(JSON.stringify(d)), d)).toBe(true)
    expect(toCSV(d)).toContain('Pindah dana;Transportasi;BCA;Flip;300;')
  })
  it('perangkat versi lama yang membuang kategorinya tidak menghapusnya di sini', () => {
    const d = make(move(300, 'cat-transport')), { categoryId: _drop, ...bare } = d.txs[0], old = { ...d, txs: [bare] }
    expect(mergeData(d, old).txs[0].categoryId).toBe('cat-transport')
    expect(mergeData(old, d).txs[0].categoryId).toBe('cat-transport')
  })
})
