import { useSyncExternalStore } from 'react'
import { makeDefaults } from './lib/defaults'
import type { GitHubConfig } from './lib/github'
import type { Account, Category, Data, Plan, Tx } from './lib/types'

export type Theme = 'light' | 'dark' | 'system'
export interface Settings { theme: Theme; hideAmounts: boolean; sidebarOpen: boolean; lastAccountId?: string; syncHintHidden?: boolean }
/** token kosong atau lewat expiresAt = perlu masuk lagi. noSilent = pembaruan diam-diam pernah ditolak Google. */
export interface GoogleConfig { email: string; token: string; expiresAt: number; fileId?: string; noSilent?: boolean }
export type Connection = (({ kind: 'github' } & GitHubConfig) | ({ kind: 'google' } & GoogleConfig)) & { auto: boolean; lastSync?: number }

const KEYS = { data: 'ft:data', settings: 'ft:settings', github: 'ft:github', owner: 'ft:owner' } as const

/** Nilai yang tersimpan di localStorage dan ikut berubah saat tab lain mengubahnya. */
function persisted<T>(key: string, fallback: () => T, valid: (v: T) => boolean = () => true, upgrade: (v: T) => T = (v) => v) {
  const read = (): T => {
    const text = localStorage.getItem(key)
    if (!text) return fallback()
    try {
      const v = JSON.parse(text) as T
      if (valid(v)) return upgrade(v)
    } catch { /* ditangani di bawah */ }
    // Jangan sampai hilang: simpan salinannya untuk diperiksa. Kalau penuh, tetap lanjut membuka aplikasi.
    try { localStorage.setItem(`${key}:rusak`, text) } catch { /* penuh */ }
    return fallback()
  }
  let value = read()
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) { value = read(); emit() }
  })
  return {
    get: () => value,
    set(next: T) {
      // Tulis dulu: kalau penyimpanan penuh, tampilan tidak boleh berpura-pura sudah tersimpan.
      if (next === null) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(next))
      value = next
      emit()
    },
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } },
  }
}

const defaultSettings = (): Settings => ({ theme: 'system', hideAmounts: false, sidebarOpen: true })
export const dataStore = persisted<Data>(KEYS.data, makeDefaults,
  (d) => !!d?.profile && [d.accounts, d.categories, d.txs].every(Array.isArray),
  (d) => (Array.isArray(d.plans) ? d : { ...d, plans: [] }))
export const settingsStore = persisted<Settings>(KEYS.settings, defaultSettings, (s) => !!s && typeof s === 'object')
/** Tersimpan di kunci lama 'ft:github'. Koneksi dari versi sebelum ada Google Drive belum punya `kind`. */
export const connectionStore = persisted<Connection | null>(KEYS.github, () => null, () => true, (c) => c && !c.kind ? { ...(c as object), kind: 'github' } as Connection : c)
/** Akun Google terakhir yang datanya ada di perangkat ini, supaya catatan dua orang tidak tercampur. */
export const ownerStore = persisted<string | null>(KEYS.owner, () => null)

export const useData = () => useSyncExternalStore(dataStore.subscribe, dataStore.get)
export const useSettings = () => useSyncExternalStore(settingsStore.subscribe, settingsStore.get)
export const useConnection = () => useSyncExternalStore(connectionStore.subscribe, connectionStore.get)
export const setSettings = (p: Partial<Settings>) => settingsStore.set({ ...settingsStore.get(), ...p })

type Lists = { accounts: Account; categories: Category; txs: Tx; plans: Plan }
const list = <K extends keyof Lists>(k: K) => dataStore.get()[k] as unknown as Lists[K][]
const stamp = (prev = 0) => Math.max(Date.now(), prev + 1)

export const newId = () => crypto.randomUUID()

/** Tambah atau ubah catatan. Menyimpan ulang catatan yang terhapus akan menghidupkannya lagi. */
export function save<K extends keyof Lists>(k: K, rec: Omit<Lists[K], 'updatedAt' | 'deletedAt'>): void {
  const cur = list(k), old = cur.find((r) => r.id === rec.id)
  const { deletedAt: _drop, ...clean } = rec as Lists[K]
  const next = { ...clean, updatedAt: stamp(old?.updatedAt) } as Lists[K]
  dataStore.set({ ...dataStore.get(), [k]: old ? cur.map((r) => (r.id === rec.id ? next : r)) : [...cur, next] })
}

export function remove(k: keyof Lists, ids: string[]): void {
  const gone = new Set(ids)
  dataStore.set({
    ...dataStore.get(),
    [k]: list(k).map((r) => {
      if (!gone.has(r.id) || r.deletedAt) return r
      const t = stamp(r.updatedAt)
      return { ...r, deletedAt: t, updatedAt: t }
    }),
  })
}

/** Mengatur kategori dana kosong mana yang dihapus dari tampilan satu rekening. */
export function setHiddenPockets(accountId: string, change: (keys: string[]) => string[]): void {
  const a = dataStore.get().accounts.find((x) => x.id === accountId)
  if (!a) return
  const { hidden = [], ...rest } = a, next = [...new Set(change(hidden))]
  if (next.join() !== hidden.join()) save('accounts', { ...rest, ...(next.length ? { hidden: next } : {}) })
}

/** Rencana menjadi transaksi, dalam satu langkah supaya tidak pernah tersimpan setengah jalan. */
export function realizePlans(made: Tx[]): void {
  const d = dataStore.get(), ids = new Set(made.map((t) => t.id)), old = new Map(d.txs.map((t) => [t.id, t.updatedAt]))
  const close = (p: Plan): Plan => { const t = stamp(p.updatedAt); return { ...p, deletedAt: t, updatedAt: t } }
  dataStore.set({
    ...d,
    plans: d.plans.map((p) => (ids.has(p.id) && !p.deletedAt ? close(p) : p)),
    txs: [...d.txs.filter((t) => !ids.has(t.id)), ...made.map((t) => ({ ...t, updatedAt: stamp(old.get(t.id)) }))],
  })
}

/** Kebalikan realizePlans, untuk tombol Urungkan. */
export function restorePlans(plans: Plan[]): void {
  const d = dataStore.get(), back = new Map(plans.map((p) => [p.id, p]))
  dataStore.set({
    ...d,
    plans: d.plans.map((p) => { const { deletedAt: _drop, ...b } = back.get(p.id) ?? p; return back.has(p.id) ? { ...b, updatedAt: stamp(p.updatedAt) } : p }),
    txs: d.txs.map((t) => { if (!back.has(t.id) || t.deletedAt) return t; const at = stamp(t.updatedAt); return { ...t, deletedAt: at, updatedAt: at } }),
  })
}

export function saveProfile(p: { name: string; avatar?: string }): void {
  dataStore.set({ ...dataStore.get(), profile: { ...p, updatedAt: stamp(dataStore.get().profile.updatedAt) } })
}

export function resetEverything(): void {
  connectionStore.set(null)
  ownerStore.set(null)
  settingsStore.set(defaultSettings())
  dataStore.set(makeDefaults())
}
