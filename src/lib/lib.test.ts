import { describe, expect, it } from 'vitest'
import { formatRp, formatShort, formatTyping, groupDigits, parseAmount } from './money'
import { addMonths, monthKey, toISO } from './dates'
import { accountBalances, byCategory, monthlySeries, summarize, totalBalance } from './ledger'
import { mergeData, sameData } from './merge'
import { applyImport, parseBackup, toCSV } from './backup'
import { makeDefaults } from './defaults'
import { checkRepo, dataPath, githubRemote, normalizeFolder, normalizeRepo, type GitHubConfig } from './github'
import { syncOnce, type Fetch } from './remote'
import type { Data, Tx } from './types'

const tx = (p: Partial<Tx>): Tx => ({
  id: 't1', type: 'expense', amount: 1000, date: '2026-12-10', accountId: 'acc-bca',
  categoryId: 'cat-makan', note: '', createdAt: 1, updatedAt: 1, ...p,
})
const withTx = (...txs: Tx[]): Data => ({ ...makeDefaults(), txs })

describe('nominal', () => {
  it.each([
    ['25000', 25000], ['25.000', 25000], ['Rp 1.250.000', 1250000], ['50rb', 50000], ['50 k', 50000],
    ['1,5jt', 1500000], ['1.5jt', 1500000], ['1.500rb', 1500000], ['2 juta', 2000000], ['10.000,00', 10000],
  ])('%s -> %d', (s, n) => expect(parseAmount(s)).toBe(n))
  it.each(['', 'abc', '0', '-5', '12x', '1.5', '5jtt', '9999999999999999999'])('menolak %j', (s) => expect(parseAmount(s)).toBeNull())
  it('format', () => {
    expect(formatRp(1250000)).toBe('Rp1.250.000')
    expect(formatRp(-5000)).toBe('-Rp5.000')
    expect(formatShort(1250000)).toBe('1,3 jt')
    expect(formatShort(45000)).toBe('45 rb')
    expect(formatShort(999960)).toBe('1 jt')
    expect(groupDigits('1250000')).toBe('1.250.000')
  })
})

describe('mengetik nominal', () => {
  const type = (text: string) => [...text].reduce((v, ch) => formatTyping(v + ch, v), '')
  it.each([['1250000', '1.250.000'], ['1.5jt', '1.5jt'], ['1,5jt', '1,5jt'], ['50rb', '50rb'], ['1.250.000', '1.250.000'], ['007', '7']])(
    '%s -> %s', (s, out) => expect(type(s)).toBe(out))
  it('menghapus satu angka tetap rapi', () => expect(formatTyping('1.23', '1.234')).toBe('123'))
})

describe('tanggal', () => {
  it('memakai tanggal lokal dan melewati batas tahun', () => {
    expect(toISO(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01')
    expect(monthKey('2026-12-10')).toBe('2026-12')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })
})

describe('saldo', () => {
  const d = withTx(
    tx({ id: 'a', type: 'income', amount: 100000, categoryId: 'cat-gaji' }),
    tx({ id: 'b', amount: 30000 }),
    tx({ id: 'c', type: 'transfer', amount: 20000, toAccountId: 'acc-gopay', categoryId: undefined }),
    tx({ id: 'd', amount: 999, deletedAt: 5 }),
    tx({ id: 'e', amount: 7000, date: '2026-11-30', categoryId: 'cat-transport' }),
  )
  it('transfer memindahkan dana, bukan income/outcome', () => {
    const b = accountBalances(d)
    expect(b.get('acc-bca')).toBe(43000)
    expect(b.get('acc-gopay')).toBe(20000)
    expect(totalBalance(d)).toBe(63000)
    expect(summarize(d, '2026-12')).toEqual({ income: 100000, expense: 30000, net: 70000 })
  })
  it('rekening terhapus tidak dihitung di total', () => {
    const x = { ...d, accounts: d.accounts.map((a) => (a.id === 'acc-gopay' ? { ...a, deletedAt: 9 } : a)) }
    expect(totalBalance(x)).toBe(43000)
  })
  it('rincian kategori terurut dan seri bulanan lengkap', () => {
    expect(byCategory(d, 'expense', null).map((c) => [c.category.id, c.total])).toEqual([['cat-makan', 30000], ['cat-transport', 7000]])
    expect(monthlySeries(d, '2026-12', 3).map((m) => [m.month, m.income, m.expense])).toEqual([
      ['2026-10', 0, 0], ['2026-11', 0, 7000], ['2026-12', 100000, 30000]])
  })
})

describe('gabung dua perangkat', () => {
  it('versi terbaru menang, tambahan dari dua sisi tetap ada, urutan tidak berpengaruh', () => {
    const a = withTx(tx({ id: 'x', amount: 1, updatedAt: 1 }), tx({ id: 'onlyA' }))
    const b = withTx(tx({ id: 'x', amount: 2, updatedAt: 2 }), tx({ id: 'onlyB' }))
    const m = mergeData(a, b)
    expect(m.txs.find((t) => t.id === 'x')!.amount).toBe(2)
    expect(m.txs).toHaveLength(3)
    expect(sameData(m, mergeData(b, a))).toBe(true)
  })
  it('penghapusan tidak hidup lagi', () => {
    const m = mergeData(withTx(tx({ updatedAt: 5, deletedAt: 5 })), withTx(tx({ updatedAt: 1 })))
    expect(m.txs[0].deletedAt).toBe(5)
  })
  it('cap waktu sama tetap konvergen', () => {
    const a = withTx(tx({ amount: 1 })), b = withTx(tx({ amount: 2 }))
    expect(sameData(mergeData(a, b), mergeData(b, a))).toBe(true)
  })
})

describe('cadangan', () => {
  it('menolak file yang salah', () => {
    expect(() => parseBackup('bukan json')).toThrow()
    expect(() => parseBackup('{"a":1}')).toThrow()
    expect(() => parseBackup(JSON.stringify(withTx(tx({ amount: 'x' as never }))))).toThrow()
    expect(() => parseBackup(JSON.stringify(withTx(tx({ date: '2026-13-45' }))))).toThrow()
  })
  it('bolak-balik utuh', () => {
    const d = withTx(tx({ note: 'kopi ☕ "enak"' }))
    expect(sameData(parseBackup(JSON.stringify(d)), d)).toBe(true)
  })
  it('gabungkan menghidupkan lagi transaksi yang terlanjur dihapus', () => {
    const now = withTx(tx({ updatedAt: 50, deletedAt: 50 }), tx({ id: 'baru' }))
    const r = applyImport(now, withTx(tx({ updatedAt: 1 })), 'merge', 100)
    expect(r.txs.filter((t) => !t.deletedAt).map((t) => t.id).sort()).toEqual(['baru', 't1'])
  })
  it('ganti semua menghapus yang tidak ada di cadangan, juga setelah sinkron', () => {
    const old = withTx(tx({ id: 'lama', updatedAt: 90 }))
    const r = applyImport(old, withTx(tx({ id: 'cad' })), 'replace', 100)
    expect(mergeData(r, old).txs.filter((t) => !t.deletedAt).map((t) => t.id)).toEqual(['cad'])
  })
  it('CSV aman untuk Excel', () => {
    const csv = toCSV(withTx(tx({ note: '=1+1;"a"' })))
    expect(csv.startsWith('\uFEFFTanggal;')).toBe(true)
    expect(csv).toContain(`"'=1+1;""a"""`)
    expect(csv).toContain('Makan & minum')
  })
})

describe('GitHub', () => {
  const res = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
  const b64 = (d: Data) => Buffer.from(JSON.stringify(d)).toString('base64')
  const cfg = { repo: 'saya/keuangan', token: 't' }
  const sync = (c: GitHubConfig, get: () => Data, apply: (d: Data) => void, f: Fetch) => syncOnce(githubRemote(c, f), get, apply)

  it('menerima URL atau owner/nama', () => {
    expect(normalizeRepo('https://github.com/saya/keuangan.git')).toBe('saya/keuangan')
    expect(normalizeRepo(' saya/keuangan ')).toBe('saya/keuangan')
    expect(normalizeRepo('keuangan')).toBeNull()
  })
  it('merapikan nama folder dan menolak yang berbahaya', () => {
    expect(['finance-tracker', ' /finance-tracker/ ', 'data\\\\uang', 'a//b', '', ' / '].map(normalizeFolder)).toEqual(['finance-tracker', 'finance-tracker', 'data/uang', 'a/b', '', ''])
    expect(['..', 'a/../b', '.', '.git', 'a?b', 'a#b', 'a%2fb'].map(normalizeFolder)).toEqual(Array(7).fill(null))
    expect([dataPath({ folder: 'finance-tracker' }), dataPath({ folder: '' }), dataPath({})]).toEqual(['finance-tracker/finance-tracker.json', 'finance-tracker.json', 'finance-tracker.json'])
  })
  it('membaca dan menulis di dalam folder', async () => {
    const urls: string[] = []
    await sync({ ...cfg, folder: 'data uang/2026' }, () => withTx(tx({})), () => {}, async (u, init) => {
      urls.push(`${init?.method ?? 'GET'} ${u}`)
      return init?.method === 'PUT' ? res(201, {}) : res(404, {})
    })
    const at = 'https://api.github.com/repos/saya/keuangan/contents/data%20uang/2026/finance-tracker.json'
    expect(urls).toEqual([`GET ${at}`, `PUT ${at}`])
  })
  it('menolak repo publik', async () => {
    await expect(checkRepo(cfg, async () => res(200, { private: false, permissions: { push: true } }))).rejects.toThrow(/publik/)
  })
  it('membedakan batas pemakaian dari izin yang kurang', async () => {
    const limited = async () => new Response('{}', { status: 403, headers: { 'x-ratelimit-remaining': '0' } })
    await expect(checkRepo(cfg, limited)).rejects.toThrow(/Terlalu sering/)
    await expect(checkRepo(cfg, async () => res(403, {}))).rejects.toThrow(/izin/)
  })
  it('file belum ada: membuat baru', async () => {
    const calls: string[] = []
    await sync(cfg, () => withTx(tx({})), () => {}, async (_u, init) => {
      calls.push(init?.method ?? 'GET')
      return init?.method === 'PUT' ? res(201, {}) : res(404, {})
    })
    expect(calls).toEqual(['GET', 'PUT'])
  })
  it('menggabungkan isi repo dan perangkat, lalu mengulang bila bentrok', async () => {
    let local = withTx(tx({ id: 'lokal', note: 'é☕' }))
    const remote = withTx(tx({ id: 'repo' }))
    let puts = 0, sent: Data | null = null
    await sync(cfg, () => local, (d) => { local = mergeData(local, d) }, async (_u, init) => {
      if (init?.method !== 'PUT') return res(200, { sha: 's' + puts, encoding: 'base64', content: b64(remote) })
      if (++puts === 1) return res(409, {})
      sent = JSON.parse(Buffer.from(JSON.parse(init.body as string).content, 'base64').toString())
      return res(200, {})
    })
    expect(puts).toBe(2)
    expect(sent!.txs.map((t) => t.id).sort()).toEqual(['lokal', 'repo'])
    expect(sent!.txs.find((t) => t.id === 'lokal')!.note).toBe('é☕')
    expect(local.txs).toHaveLength(2)
  })
  it('tidak membuat commit kalau tidak ada perubahan', async () => {
    const d = withTx(tx({}))
    let puts = 0
    await sync(cfg, () => d, () => {}, async (_u, init) => {
      if (init?.method === 'PUT') puts++
      return res(200, { sha: 's', encoding: 'base64', content: b64(d) })
    })
    expect(puts).toBe(0)
  })
  it('isi repo rusak tidak ditimpa', async () => {
    let puts = 0
    await expect(sync(cfg, () => withTx(), () => {}, async (_u, init) => {
      if (init?.method === 'PUT') puts++
      return res(200, { sha: 's', encoding: 'base64', content: Buffer.from('rusak').toString('base64') })
    })).rejects.toThrow()
    expect(puts).toBe(0)
  })
})
