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
const pay = (amount: number, p: Partial<Tx> = {}) => tx({ type: 'income', amount, accountId: 'acc-bca', categoryId: 'cat-gaji', ...p })
const make = (...txs: Tx[]): Data => ({ ...makeDefaults(), txs })
const at = (d: Data, id = 'acc-flip') => { const r = pockets(d, id); return [r.list.map((p) => [p.category.id, p.left]), r.free] }

describe('dana per kategori di rekening', () => {
  it('gaji masuk, lalu dibagi ke kategori di rekening lain', () => {
    const d = make(pay(1000), move(300, 'cat-transport', { fromCategoryId: 'cat-gaji' }), move(200, 'cat-belanja', { fromCategoryId: 'cat-gaji' }), tx({ amount: 80 }))
    expect(at(d, 'acc-bca')).toEqual([[['cat-gaji', 500]], 0])
    expect(at(d)).toEqual([[['cat-transport', 220], ['cat-belanja', 200]], 0])
  })
  it('geser antar kategori di rekening yang sama: total tetap', () => {
    const d = make(move(300, 'cat-transport'), move(100, 'cat-belanja', { accountId: 'acc-flip', fromCategoryId: 'cat-transport' }))
    expect(at(d)).toEqual([[['cat-transport', 200], ['cat-belanja', 100]], 0])
    expect(accountBalances(d).get('acc-flip')).toBe(300)
  })
  it('uang yang belum berkategori bisa dibagi di rekening yang sama', () => {
    const d = make(move(500), move(300, 'cat-transport', { accountId: 'acc-flip' }))
    expect(at(d)).toEqual([[['cat-transport', 300]], 200])
  })
  it('outcome tanpa dana sendiri memakai yang tanpa kategori, lalu gaji, bukan yang disisihkan', () => {
    const d = make(pay(1000, { accountId: 'acc-flip' }), move(300, 'cat-transport'), move(50), tx({ amount: 120, categoryId: 'cat-makan' }))
    expect(at(d)).toEqual([[['cat-gaji', 930], ['cat-transport', 300]], 0])
  })
  it('urutan mencatat tidak membuat angka aneh: belanja dicatat sebelum gajinya', () => {
    expect(at(make(tx({ amount: 100, date: '2026-12-01', categoryId: 'cat-makan' }), pay(1000, { accountId: 'acc-flip' })))).toEqual([[['cat-gaji', 900]], 0])
  })
  it('kelewatan: kategori jadi nol, kelebihannya dari uang lain', () => {
    expect(at(make(move(100, 'cat-transport'), move(50), tx({ amount: 120 })))).toEqual([[['cat-transport', 0]], 30])
  })
  it('gaji yang sudah habis dipindah tidak ditampilkan', () => {
    expect(at(make(pay(100), move(100, 'cat-transport', { fromCategoryId: 'cat-gaji' })), 'acc-bca')).toEqual([[], 0])
  })
  it('pindah dana tetap bukan income atau outcome', () => {
    const d = make(move(300, 'cat-transport', { fromCategoryId: 'cat-gaji' }))
    expect([summarize(d, null), byCategory(d, 'expense', null)]).toEqual([{ income: 0, expense: 0, net: 0 }, []])
  })
  it('jumlah semua kategori dan yang tanpa kategori selalu sama dengan saldo', () => {
    let s = 5
    const int = (k: number) => (s = (s * 16807) % 2147483647) % k
    for (let k = 0; k < 300; k++) {
      const cats = ['cat-transport', 'cat-belanja', 'cat-gaji', undefined], accs = ['acc-flip', 'acc-bca', 'acc-gopay']
      const d = make(...Array.from({ length: 30 }, () => {
        const a = accs[int(3)], amount = 1 + int(99), kind = int(3)
        return kind === 0 ? tx({ amount, accountId: a, categoryId: cats[int(2)] }) : kind === 1 ? pay(amount, { accountId: a })
          : move(amount, cats[int(4)], { accountId: a, toAccountId: accs[int(3)], fromCategoryId: cats[int(4)] })
      }))
      d.accounts = d.accounts.map((a) => ({ ...a, initial: int(400) - 200 }))
      for (const a of accs) {
        const r = pockets(d, a)
        expect(r.free + r.list.reduce((t, p) => t + p.left, 0)).toBe(accountBalances(d).get(a))
        expect(r.list.every((p) => p.left >= 0)).toBe(true)
      }
    }
  })
  it('ikut cadangan dan CSV, dan pindah dana lama tanpa kategori tetap terbaca', () => {
    const d = make(move(300, 'cat-transport', { fromCategoryId: 'cat-gaji' }), move(5))
    expect(sameData(parseBackup(JSON.stringify(d)), d)).toBe(true)
    expect(toCSV(d)).toContain('Pindah dana;Transportasi;BCA;Flip;300;')
  })
  it('perangkat versi lama yang membuang kategorinya tidak menghapusnya di sini', () => {
    const d = make(move(300, 'cat-transport', { fromCategoryId: 'cat-gaji' })), { categoryId: _a, fromCategoryId: _b, ...bare } = d.txs[0], old = { ...d, txs: [bare] }
    for (const m of [mergeData(d, old), mergeData(old, d)]) expect([m.txs[0].categoryId, m.txs[0].fromCategoryId]).toEqual(['cat-transport', 'cat-gaji'])
  })
  it('kategori bernama sama dari income dan outcome jadi satu', () => {
    const d = make(pay(500, { accountId: 'acc-flip', categoryId: 'cat-lain-masuk' }), move(100, 'cat-lain-keluar'), tx({ amount: 50, categoryId: 'cat-lain-keluar' }))
    expect(at(d)).toEqual([[['cat-lain-keluar', 550]], 0])
    d.categories.push({ id: 'dobel', name: '  transportasi ', kind: 'income', icon: 'dots', order: 9, updatedAt: 1 })
    d.txs.push(pay(40, { accountId: 'acc-flip', categoryId: 'dobel' }), move(10, 'cat-transport'))
    expect(at(d)[0]).toEqual([['cat-lain-keluar', 550], ['cat-transport', 50]])
  })
  it('kategori kosong yang dihapus hilang, dan muncul lagi kalau terisi', () => {
    const hide = (d: Data): Data => ({ ...d, accounts: d.accounts.map((a) => (a.id === 'acc-flip' ? { ...a, hidden: ['transportasi'] } : a)) })
    const spent = [move(100, 'cat-transport'), tx({ amount: 100 })]
    expect(at(make(...spent))[0]).toEqual([['cat-transport', 0]])
    expect(at(hide(make(...spent)))).toEqual([[], 0])
    expect(at(hide(make(...spent, move(70, 'cat-transport'))))).toEqual([[['cat-transport', 70]], 0])
    const d = hide(make())
    expect(sameData(parseBackup(JSON.stringify(d)), d)).toBe(true)
  })
  it('kategori yang dihapus di Setting tidak tampil lagi kalau dananya sudah nol', () => {
    const d = make(move(100, 'cat-transport'), tx({ amount: 100 }))
    d.categories = d.categories.map((c) => (c.id === 'cat-transport' ? { ...c, deletedAt: 5 } : c))
    expect(at(d)).toEqual([[], 0])
  })
})
