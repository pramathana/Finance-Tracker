import { describe, expect, it } from 'vitest'
import { applyImport, parseBackup, toCSV } from './backup'
import { makeDefaults } from './defaults'
import { byCategory, monthlySeries, summarize, totalBalance } from './ledger'
import { mergeData, sameData } from './merge'
import { missing, pendingPlans, planToTx } from './plan'
import type { Data, Plan, Tx } from './types'

const TODAY = '2026-12-23'
const plan = (id: string, p: Partial<Plan> = {}): Plan => ({ id, type: 'expense', amount: 50_000, date: '2026-12-30', accountId: 'acc-bca', categoryId: 'cat-makan', note: 'rencana', createdAt: 1, updatedAt: 1, ...p })
const tx = (id: string, p: Partial<Tx> = {}): Tx => ({ ...plan(id), accountId: 'acc-bca', date: TODAY, ...p }) as Tx
const make = (plans: Plan[], txs: Tx[] = []): Data => ({ ...makeDefaults(), plans, txs })

describe('rencana', () => {
  it('tidak dihitung di mana pun sebelum disimpan', () => {
    const d = make([plan('a'), plan('b', { type: 'income', date: '2026-12-01' })])
    expect([totalBalance(d), summarize(d, null), byCategory(d, 'expense', null)]).toEqual([0, { income: 0, expense: 0, net: 0 }, []])
    expect(monthlySeries(d, '2026-12', 1)[0]).toMatchObject({ income: 0, expense: 0 })
    expect(toCSV(d).split('\r\n')).toHaveLength(1)
  })
  it('dipisah per jenis dan urut dari tanggal terdekat', () => {
    const d = make([plan('jauh', { date: '2027-01-05' }), plan('dekat', { date: '2026-12-24' }), plan('masuk', { type: 'income' }), plan('hapus', { deletedAt: 9 })])
    expect(pendingPlans(d, 'expense').map((p) => p.id)).toEqual(['dekat', 'jauh'])
    expect(pendingPlans(d, 'income').map((p) => p.id)).toEqual(['masuk'])
  })
  it('menjadi transaksi: tanggal depan dicatat hari ini, tanggal lampau dipertahankan', () => {
    const d = make([])
    expect(planToTx(plan('a'), d, TODAY, 7)).toMatchObject({ id: 'a', type: 'expense', amount: 50_000, date: TODAY, categoryId: 'cat-makan', createdAt: 7 })
    expect(planToTx(plan('a', { date: '2026-12-20' }), d, TODAY, 7)!.date).toBe('2026-12-20')
  })
  it('yang belum lengkap tidak bisa langsung disimpan, juga kalau rekening atau kategorinya sudah dihapus', () => {
    const d = make([])
    expect([missing(plan('a', { categoryId: undefined }), d), missing(plan('a', { accountId: undefined }), d), missing(plan('a'), d)]).toEqual(['kategori', 'rekening', null])
    const gone = { ...d, accounts: d.accounts.map((a) => (a.id === 'acc-bca' ? { ...a, deletedAt: 5 } : a)) }
    expect(missing(plan('a'), gone)).toBe('rekening')
    expect(planToTx(plan('a'), gone, TODAY, 7)).toBeNull()
  })
  it('disimpan di dua perangkat sekaligus: tetap satu transaksi', () => {
    const d = make([plan('a')]), save = (now: number): Data => ({ ...d, plans: [plan('a', { deletedAt: now, updatedAt: now })], txs: [{ ...planToTx(plan('a'), d, TODAY, now)!, updatedAt: now }] })
    const m = mergeData(save(100), save(200))
    expect([m.txs.length, summarize(m, null).expense, pendingPlans(m).length]).toEqual([1, 50_000, 0])
  })
  it('disimpan di satu perangkat, diubah di perangkat lain: tidak muncul dua kali', () => {
    const m = mergeData(make([plan('a', { deletedAt: 100, updatedAt: 100 })], [tx('a', { updatedAt: 100 })]), make([plan('a', { amount: 9, updatedAt: 200 })]))
    expect([pendingPlans(m), summarize(m, null).expense]).toEqual([[], 50_000])
  })
  it('data dan cadangan lama tanpa rencana tetap terbaca, dan tidak memicu penulisan ulang', () => {
    const { plans: _none, ...old } = makeDefaults()
    expect(parseBackup(JSON.stringify(old)).plans).toEqual([])
    expect(sameData(parseBackup(JSON.stringify(old)), makeDefaults())).toBe(true)
    // Perangkat yang masih versi lama mengirim data tanpa rencana: rencana di sini tidak boleh hilang.
    expect(pendingPlans(mergeData(make([plan('a')]), parseBackup(JSON.stringify(old))))).toHaveLength(1)
  })
  it('ikut cadangan bolak-balik, termasuk yang belum lengkap', () => {
    const d = make([plan('a', { accountId: undefined, categoryId: undefined }), plan('b')])
    expect(sameData(parseBackup(JSON.stringify(d)), d)).toBe(true)
    expect(() => parseBackup(JSON.stringify(make([plan('a', { amount: 0 })])))).toThrow()
    expect(() => parseBackup(JSON.stringify(make([plan('a', { date: 'besok' })])))).toThrow()
  })
  it('memulihkan cadangan lama tidak menghidupkan rencana yang sudah jadi transaksi', () => {
    const now = make([plan('a', { deletedAt: 50, updatedAt: 50 })], [tx('a', { updatedAt: 50 })])
    const r = applyImport(now, make([plan('a'), plan('b')]), 'merge', 100)
    expect(r.plans.filter((p) => !p.deletedAt).map((p) => p.id)).toEqual(['b'])
  })
})
