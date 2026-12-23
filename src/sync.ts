import { useSyncExternalStore } from 'react'
import { GOOGLE_CLIENT_ID } from './config'
import { makeDefaults } from './lib/defaults'
import { dataPath, githubRemote } from './lib/github'
import { authUrl, driveRemote, fetchEmail, parseCallback, type Callback } from './lib/google'
import { alive } from './lib/ledger'
import { mergeData, sameData } from './lib/merge'
import { OfflineError, SignInError, syncOnce, type Remote } from './lib/remote'
import { connectionStore, dataStore, ownerStore, type Connection } from './store'

interface Account { email: string; token: string; expiresAt: number }
/** signin: izin Google habis. choose: akun Google berbeda dari pemilik catatan di perangkat ini. */
type Status = { state: 'idle' | 'syncing' | 'signin' } | { state: 'error'; error: string } | { state: 'choose'; account: Account; owner: string }
let status: Status = { state: 'idle' }
const listeners = new Set<() => void>()
const setStatus = (s: Status) => { status = s; listeners.forEach((l) => l()) }
const fail = (error: string) => setStatus({ state: 'error', error })
export const useSyncStatus = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => status)

/* ---------- Sinkron ---------- */

const place = (c: Connection) => (c.kind === 'github' ? `github:${c.repo}/${dataPath(c)}` : `google:${c.email}`)
const isCurrent = (c: Connection) => { const now = connectionStore.get(); return !!now && place(now) === place(c) }
/** Ubah koneksi hanya kalau belum diputus atau diganti selama proses berjalan. */
const patch = (c: Connection, change: object) => { if (isCurrent(c)) connectionStore.set({ ...connectionStore.get()!, ...change } as Connection) }
const expired = (c: Connection) => c.kind === 'google' && (!c.token || c.expiresAt < Date.now() + 60_000)

const remoteOf = (c: Connection): Remote =>
  c.kind === 'github' ? githubRemote(c) : driveRemote(c.token, c.fileId, (fileId) => { if (fileId !== c.fileId) patch(c, { fileId }) })

let running: Promise<void> | null = null
let timer = 0
let applying = false

/** Sinkron sekarang. Panggilan yang bersamaan menumpang pada proses yang sedang berjalan. */
export function syncNow(): Promise<void> {
  clearTimeout(timer)
  timer = 0
  running ??= (async () => {
    const c = connectionStore.get()
    if (!c || status.state === 'choose') return
    if (expired(c)) return setStatus({ state: 'signin' })
    setStatus({ state: 'syncing' })
    try {
      await syncOnce(remoteOf(c), dataStore.get, (remote) => {
        if (!isCurrent(c)) return
        const merged = mergeData(dataStore.get(), remote)
        applying = true
        try { if (!sameData(merged, dataStore.get())) dataStore.set(merged) } finally { applying = false }
        // Ada catatan baru selama proses berjalan: kirim di putaran berikutnya.
        if (!sameData(merged, remote)) schedule()
      })
      if (c.kind === 'google' && isCurrent(c)) ownerStore.set(c.email)
      patch(c, { lastSync: Date.now() })
      setStatus({ state: 'idle' })
    } catch (e) {
      if (!isCurrent(c)) return setStatus({ state: 'idle' })
      if (e instanceof SignInError) { patch(c, { token: '' }); return setStatus({ state: 'signin' }) }
      fail((e as Error).message)
      if (e instanceof OfflineError) schedule(60_000)
    }
  })().finally(() => { running = null })
  return running
}

function schedule(delay = 4000): void {
  clearTimeout(timer)
  timer = window.setTimeout(() => { timer = 0; if (connectionStore.get()?.auto) void syncNow() }, delay)
}

export function disconnect(): void {
  connectionStore.set(null)
  setStatus({ state: 'idle' })
}
export function clearSyncError(): void { setStatus({ state: 'idle' }) }

/**
 * Putuskan lalu kosongkan perangkat (komputer bersama). Hanya kalau semua catatan sudah pasti terkirim.
 * false = belum terkirim, jadi tidak ada yang dihapus.
 */
export async function disconnectAndClear(): Promise<boolean> {
  await syncNow()
  if (status.state !== 'idle') return false
  dataStore.set(makeDefaults())
  ownerStore.set(null)
  disconnect()
  return true
}

/* ---------- Masuk dengan Google ---------- */

const PENDING = 'ft:oauth'
interface Pending { state: string; back: string; silent: boolean; at: number }
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '')

/** Pindah ke halaman masuk Google. Setelah selesai, Google membuka aplikasi ini lagi. */
export function signIn(o: { hint?: string; silent?: boolean } = {}): void {
  const p: Pending = { state: crypto.randomUUID(), back: location.hash, silent: !!o.silent, at: Date.now() }
  localStorage.setItem(PENDING, JSON.stringify(p))
  location.assign(authUrl({ clientId: GOOGLE_CLIENT_ID, redirectUri: redirectUri(), state: p.state, ...o }))
}

const readPending = (): Pending | null => { try { return JSON.parse(localStorage.getItem(PENDING) ?? 'null') } catch { return null } }

/** Ambil jawaban Google dan segera bersihkan alamatnya, supaya token tidak tertinggal di riwayat browser. */
function takeCallback(): (Callback & { silent: boolean }) | null {
  const cb = parseCallback(location.hash)
  if (!cb) return null
  const p = readPending()
  localStorage.removeItem(PENDING)
  history.replaceState(null, '', location.pathname + (p?.back || '#/'))
  // Jawaban yang tidak diminta dari perangkat ini diabaikan: bisa jadi tautan jebakan ke akun orang lain.
  if (!p || p.state !== cb.state || Date.now() - p.at > 15 * 60_000) return { ...cb, token: undefined, error: 'state', silent: false }
  return { ...cb, silent: p.silent }
}

async function finishSignIn(cb: Callback & { silent: boolean }): Promise<void> {
  const c = connectionStore.get()
  if (cb.silent && !cb.token) {
    // Google perlu bertanya ke pengguna. Jangan coba diam-diam lagi sampai ia masuk sendiri.
    if (c?.kind === 'google') patch(c, { noSilent: true })
    return setStatus({ state: 'signin' })
  }
  if (!cb.token) return fail(cb.error === 'access_denied' ? 'Kamu membatalkan masuk Google. Catatanmu tetap aman di perangkat ini.' : 'Masuk Google tidak selesai. Coba sekali lagi.')
  if (!cb.granted) return fail('Izin Google Drive belum dicentang, jadi catatan belum bisa disimpan. Masuk lagi, lalu centang izinnya.')
  setStatus({ state: 'syncing' })
  try {
    const account: Account = { email: await fetchEmail(cb.token), token: cb.token, expiresAt: Date.now() + cb.expiresIn * 1000 }
    const owner = ownerStore.get() ?? (c?.kind === 'google' ? c.email : null)
    if (owner && owner !== account.email && alive(dataStore.get().txs).length + alive(dataStore.get().plans).length) return setStatus({ state: 'choose', account, owner })
    await connectAccount(account)
  } catch (e) { fail((e as Error).message) }
}

/** `fresh`: buang catatan orang lain di perangkat ini dan pakai isi Drive akun ini saja. */
export async function connectAccount(a: Account, fresh = false): Promise<void> {
  const c = connectionStore.get()
  const same = c?.kind === 'google' && c.email === a.email
  setStatus({ state: 'idle' })
  if (fresh) { connectionStore.set(null); dataStore.set(makeDefaults()) }
  connectionStore.set({ kind: 'google', ...a, auto: same ? c.auto : true, ...(same && c.fileId ? { fileId: c.fileId } : {}) })
  await syncNow()
}

/** Sedang tidak ada yang diketik, jadi aman berpindah halaman sebentar. */
const idle = () => !document.querySelector('dialog[open]') && ![...document.querySelectorAll<HTMLInputElement>('.money-input input')].some((i) => i.value)
const isIosApp = () => (navigator as { standalone?: boolean }).standalone === true

/** Perbarui izin Google yang habis tanpa bertanya. false = tidak bisa, pengguna perlu menekan "Masuk lagi". */
async function renewSilently(): Promise<boolean> {
  const c = connectionStore.get()
  // Di iPhone, aplikasi layar utama membuka halaman luar di jendela terpisah, jadi hanya atas permintaan pengguna.
  if (!GOOGLE_CLIENT_ID || c?.kind !== 'google' || c.noSilent || isIosApp() || !navigator.onLine) return false
  if (Date.now() - (readPending()?.at ?? 0) < 120_000) return false
  let touched = false
  const touch = () => { touched = true }
  window.addEventListener('pointerdown', touch)
  window.addEventListener('keydown', touch)
  try {
    // Pastikan Google benar-benar terjangkau. Kalau tidak, pengguna malah terdampar di halaman galat.
    await fetch('https://www.googleapis.com/drive/v3/about?fields=user', { cache: 'no-store', signal: AbortSignal.timeout(3000) })
  } catch { return false } finally {
    window.removeEventListener('pointerdown', touch)
    window.removeEventListener('keydown', touch)
  }
  if (touched || !idle() || document.visibilityState !== 'visible') return false
  signIn({ hint: c.email, silent: true })
  return true
}

/** Sinkron otomatis: saat dibuka, 4 detik setelah perubahan, saat ditinggalkan, saat online lagi, dan saat kembali. */
export function startAutoSync(): void {
  const auto = async () => {
    const c = connectionStore.get()
    if (!c?.auto || !navigator.onLine) return
    if (expired(c) && (await renewSilently())) return
    void syncNow()
  }
  dataStore.subscribe(() => { if (!applying && connectionStore.get()?.auto) schedule() })
  window.addEventListener('online', auto)
  document.addEventListener('visibilitychange', () => {
    // Di HP aplikasi bisa langsung dimatikan setelah ditinggalkan, jadi perubahan yang menunggu dikirim sekarang.
    if (document.visibilityState === 'hidden') { if (timer && connectionStore.get()?.auto) void syncNow(); return }
    if (Date.now() - (connectionStore.get()?.lastSync ?? 0) > 5 * 60_000) void auto()
  })
  const cb = takeCallback()
  if (cb) void finishSignIn(cb)
  else void auto()
}
