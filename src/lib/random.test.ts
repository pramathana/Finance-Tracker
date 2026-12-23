import { expect, it } from 'vitest'
import { applyImport, parseBackup } from './backup'
import { makeDefaults } from './defaults'
import { accountBalances, accountSummary, alive, byCategory, effectOn, monthlySeries, summarize, totalBalance } from './ledger'
import { mergeData, sameData } from './merge'
import type { Data, Tx } from './types'

// Uji acak: aturan yang harus selalu benar, apa pun datanya. Benih tetap supaya kegagalan bisa diulang.
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const int = (n: number) => Math.floor(rnd() * n)
const pick = <T>(a: T[]) => a[int(a.length)]
const pad = (n: number) => String(n).padStart(2, '0')

function randomData(n: number): Data {
  const d = makeDefaults()
  d.accounts = d.accounts.map((a) => ({ ...a, initial: int(9_000_000) - 1_000_000, updatedAt: int(9), ...(rnd() < 0.15 ? { deletedAt: 5 } : {}) }))
  d.txs = Array.from({ length: n }, (): Tx => {
    const type = pick(['income', 'expense', 'transfer'] as const)
    const from = pick(d.accounts).id
    const updatedAt = 1 + int(9)
    return {
      id: `t${int(n * 2)}`, type, amount: 1 + int(5_000_000), date: `2026-${pad(1 + int(12))}-${pad(1 + int(28))}`, accountId: from,
      ...(type === 'transfer' ? { toAccountId: pick(d.accounts.filter((a) => a.id !== from)).id } : { categoryId: pick(d.categories.filter((c) => c.kind === type)).id }),
      note: '', createdAt: int(99), updatedAt, ...(rnd() < 0.2 ? { deletedAt: updatedAt } : {}),
    }
  }).filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i)
  return d
}
const times = (n: number, run: () => void) => { for (let i = 0; i < n; i++) run() }
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)

it('uang tidak muncul atau hilang: saldo = awal + income - outcome', () => times(150, () => {
  const d = randomData(40), all = summarize(d, null)
  expect(sum([...accountBalances(d).values()])).toBe(sum(d.accounts.map((a) => a.initial)) + all.net)
  expect(totalBalance(d)).toBe(sum(alive(d.accounts).map((a) => accountBalances(d).get(a.id)!)))
}))

it('riwayat satu rekening menjelaskan saldonya', () => times(100, () => {
  const d = randomData(40), a = pick(d.accounts)
  expect(a.initial + sum(alive(d.txs).map((t) => effectOn(t, a.id)))).toBe(accountBalances(d).get(a.id))
}))

it('rincian per kategori di tiap rekening cocok dengan saldonya', () => times(100, () => {
  const d = randomData(40), total = (kind: 'income' | 'expense', id?: string) => sum(byCategory(d, kind, null, id).map((c) => c.total))
  for (const a of d.accounts) {
    const s = accountSummary(d, a.id)
    expect([s.balance, s.income, s.expense]).toEqual([accountBalances(d).get(a.id), total('income', a.id), total('expense', a.id)])
  }
  expect(sum(d.accounts.map((a) => total('expense', a.id)))).toBe(total('expense'))
}))

it('jumlah per bulan dan per kategori sama dengan total', () => times(100, () => {
  const d = randomData(40), all = summarize(d, null), months = monthlySeries(d, '2026-12', 12)
  expect(sum(months.map((m) => m.income))).toBe(all.income)
  expect(sum(months.map((m) => m.expense))).toBe(all.expense)
  expect(sum(byCategory(d, 'expense', null).map((c) => c.total))).toBe(all.expense)
}))

it('gabung data: urutan dan pengulangan tidak mengubah hasil', () => times(150, () => {
  const [a, b, c] = [randomData(15), randomData(15), randomData(15)]
  expect(sameData(mergeData(a, b), mergeData(b, a))).toBe(true)
  expect(sameData(mergeData(mergeData(a, b), c), mergeData(a, mergeData(b, c)))).toBe(true)
  expect(sameData(mergeData(mergeData(a, b), b), mergeData(a, b))).toBe(true)
}))

it('cadangan bolak-balik, dan "ganti semua" menghasilkan isi cadangan persis', () => times(80, () => {
  const now = randomData(20), bak = randomData(20)
  expect(sameData(parseBackup(JSON.stringify(bak)), bak)).toBe(true)
  const r = mergeData(applyImport(now, bak, 'replace', 1000), now)
  expect(alive(r.txs).map((t) => [t.id, t.amount]).sort()).toEqual(alive(bak.txs).map((t) => [t.id, t.amount]).sort())
  expect(totalBalance(r)).toBe(totalBalance(bak))
}))
