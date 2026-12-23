import { describe, expect, it } from 'vitest'
import { makeDefaults } from './defaults'
import { authUrl, DRIVE_SCOPE, driveRemote, parseCallback } from './google'
import { mergeData, sameData } from './merge'
import { OfflineError, SignInError, syncOnce, type Fetch } from './remote'
import type { Data, Tx } from './types'

const tx = (id: string, p: Partial<Tx> = {}): Tx => ({ id, type: 'expense', amount: 1000, date: '2026-12-10', accountId: 'acc-bca', categoryId: 'cat-makan', note: 'kopi ☕', createdAt: 1, updatedAt: 1, ...p })
const withTx = (...txs: Tx[]): Data => ({ ...makeDefaults(), txs })

/** Google Drive tiruan. `lag`: file baru belum muncul di pencarian, seperti Drive asli. */
class FakeDrive {
  files = new Map<string, { name: string; role: string; parent?: string; body: string; rev: number; trashed: boolean; listed: boolean }>()
  log: string[] = []
  lag = false
  beforeWrite?: () => void
  fetch: Fetch = async (url, init = {}) => {
    const u = new URL(url), method = init.method ?? 'GET', id = u.pathname.split('/files/')[1]
    this.log.push(`${method} ${u.pathname.replace('/drive/v3', '')}`)
    const ok = (b: unknown) => new Response(JSON.stringify(b)), none = () => new Response('{}', { status: 404 })
    const show = (k: string) => ({ id: k, headRevisionId: String(this.files.get(k)!.rev), trashed: this.files.get(k)!.trashed })
    if (method === 'POST') {
      const raw = String(init.body)
      const [about, body] = u.searchParams.get('uploadType') === 'multipart'
        ? [JSON.parse(raw.split('\r\n\r\n')[1].split('\r\n--')[0]), raw.split('\r\n\r\n')[2].split('\r\n--')[0]] : [JSON.parse(raw), '']
      const k = `f${this.files.size + 1}`
      this.files.set(k, { name: about.name, role: about.appProperties.financeTracker, parent: about.parents?.[0], body, rev: 1, trashed: false, listed: !this.lag })
      return ok({ id: k })
    }
    if (!id) {
      const role = u.searchParams.get('q')!.match(/value='(\w+)'/)![1]
      return ok({ files: [...this.files].filter(([, x]) => x.role === role && !x.trashed && x.listed).map(([k]) => show(k)) })
    }
    const file = this.files.get(id)
    if (!file) return none()
    if (method === 'PATCH') {
      if (u.pathname.startsWith('/upload')) { file.body = String(init.body); file.rev++ } else Object.assign(file, JSON.parse(String(init.body)))
      return ok({ id })
    }
    if (u.searchParams.get('alt') === 'media') return new Response(file.body)
    this.beforeWrite?.()
    return ok(show(id))
  }
  data = () => [...this.files.values()].filter((x) => x.role === 'data' && !x.trashed)
}
const device = (drive: FakeDrive, start: Data) => {
  const d = { data: start, id: undefined as string | undefined, sync: async () => {
    await syncOnce(driveRemote('t', d.id, (id) => { d.id = id }, drive.fetch), () => d.data, (r) => { d.data = mergeData(d.data, r) })
  } }
  return d
}
const ids = (d: Data) => d.txs.filter((t) => !t.deletedAt).map((t) => t.id).sort()

describe('masuk Google', () => {
  it('hanya meminta izin file milik aplikasi', () => {
    const q = new URL(authUrl({ clientId: 'c', redirectUri: 'https://x/', state: 's' })).searchParams
    expect([q.get('scope'), q.get('response_type'), q.get('prompt'), q.get('state')]).toEqual([DRIVE_SCOPE, 'token', 'select_account', 's'])
    const silent = new URL(authUrl({ clientId: 'c', redirectUri: 'https://x/', state: 's', hint: 'a@b.c', silent: true })).searchParams
    expect([silent.get('prompt'), silent.get('login_hint')]).toEqual(['none', 'a@b.c'])
    expect(new URL(authUrl({ clientId: 'c', redirectUri: 'https://x/', state: 's', hint: 'a@b.c' })).searchParams.has('prompt')).toBe(false)
  })
  it('membaca jawaban, dan tidak salah mengira alamat halaman biasa', () => {
    expect(parseCallback(`#state=s&access_token=tok&expires_in=3599&scope=${encodeURIComponent(DRIVE_SCOPE)}`)).toMatchObject({ state: 's', token: 'tok', expiresIn: 3599, granted: true })
    expect(parseCallback('#state=s&access_token=tok&expires_in=3599&scope=openid')!.granted).toBe(false)
    expect(parseCallback('#error=access_denied&state=s')).toMatchObject({ error: 'access_denied', token: undefined })
    for (const h of ['', '#/', '#/outcome?kategori=cat-makan', '#access_token=x']) expect(parseCallback(h)).toBeNull()
  })
})

describe('Google Drive', () => {
  it('membuat satu file di dalam satu folder, lalu perangkat kedua menerima isinya', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a'))), b = device(drive, withTx(tx('b')))
    await a.sync(); await b.sync(); await a.sync()
    expect([...drive.files.values()].map((x) => [x.name, x.role, x.parent])).toEqual([['Finance Tracker', 'folder', undefined], ['finance-tracker.json', 'data', 'f1']])
    expect(ids(a.data)).toEqual(['a', 'b'])
    expect(sameData(a.data, b.data)).toBe(true)
    expect(a.data.txs[0].note).toBe('kopi ☕')
  })
  it('tidak menulis kalau tidak ada perubahan', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a')))
    await a.sync(); drive.log = []; await a.sync()
    expect(drive.log.filter((l) => !l.startsWith('GET'))).toEqual([])
  })
  it('pencarian Drive yang terlambat tidak membuat file ganda', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a')))
    drive.lag = true
    await a.sync(); a.data = mergeData(a.data, withTx(tx('a2'))); await a.sync()
    expect(drive.data()).toHaveLength(1)
    expect(ids(JSON.parse(drive.data()[0].body))).toEqual(['a', 'a2'])
  })
  it('perangkat lain menulis di tengah proses: diulang, tidak tertimpa', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a'))), b = device(drive, withTx())
    await a.sync(); await b.sync()
    a.data = mergeData(a.data, withTx(tx('a2')))
    drive.beforeWrite = () => {
      drive.beforeWrite = undefined
      const f = drive.data()[0]
      f.body = JSON.stringify(mergeData(JSON.parse(f.body), withTx(tx('b2')))); f.rev++
    }
    await a.sync()
    expect(ids(JSON.parse(drive.data()[0].body))).toEqual(['a', 'a2', 'b2'])
  })
  it('dua file kembar digabung jadi satu', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a'))), b = device(drive, withTx(tx('b')))
    drive.lag = true; await a.sync(); await b.sync()
    for (const f of drive.files.values()) f.listed = true
    drive.lag = false
    expect(drive.data()).toHaveLength(2)
    await a.sync(); await b.sync(); await a.sync()
    expect(drive.data()).toHaveLength(1)
    expect([ids(a.data), ids(b.data)]).toEqual([['a', 'b'], ['a', 'b']])
  })
  it('file dibuang pengguna: dibuat lagi dari catatan di perangkat', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a')))
    await a.sync()
    drive.data()[0].trashed = true
    await a.sync()
    expect(ids(JSON.parse(drive.data()[0].body))).toEqual(['a'])
  })
  it('file rusak tidak ditimpa', async () => {
    const drive = new FakeDrive(), a = device(drive, withTx(tx('a')))
    await a.sync(); drive.data()[0].body = 'rusak'
    await expect(a.sync()).rejects.toThrow(/rusak/)
    expect(drive.data()[0].body).toBe('rusak')
  })
  it.each([
    [401, 'authError', SignInError, /Masuk lagi/], [403, 'insufficientPermissions', SignInError, /Masuk lagi/],
    [403, 'storageQuotaExceeded', Error, /penuh/], [403, 'userRateLimitExceeded', OfflineError, /sibuk/],
    [403, 'accessNotConfigured', Error, /belum diaktifkan/], [500, 'backendError', OfflineError, /gangguan/],
  ])('galat %d %s dijelaskan', async (status, reason, type, text) => {
    const f: Fetch = async () => new Response(JSON.stringify({ error: { errors: [{ reason }] } }), { status })
    const run = syncOnce(driveRemote('t', undefined, () => {}, f), () => withTx(), () => {})
    await expect(run).rejects.toThrow(text)
    await expect(run).rejects.toBeInstanceOf(type)
  })
})
