import { useSyncExternalStore } from 'react'
import { OfflineError, sameTarget, syncOnce } from './lib/github'
import { mergeData, sameData } from './lib/merge'
import { dataStore, githubStore } from './store'

type Status = { state: 'idle' | 'syncing' | 'error'; error?: string }
let status: Status = { state: 'idle' }
const listeners = new Set<() => void>()
const setStatus = (s: Status) => { status = s; listeners.forEach((l) => l()) }
export const useSyncStatus = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => status)

let running: Promise<void> | null = null
let timer = 0
let applying = false

/** Sinkron sekarang. Panggilan yang bersamaan menumpang pada proses yang sedang berjalan. */
export function syncNow(): Promise<void> {
  clearTimeout(timer)
  timer = 0
  running ??= (async () => {
    const cfg = githubStore.get()
    if (!cfg) return
    setStatus({ state: 'syncing' })
    try {
      await syncOnce(cfg, dataStore.get, (remote) => {
        if (!sameTarget(githubStore.get(), cfg)) return // diputus atau diganti di tengah jalan
        const merged = mergeData(dataStore.get(), remote)
        applying = true
        try { if (!sameData(merged, dataStore.get())) dataStore.set(merged) } finally { applying = false }
        // Ada catatan baru selama proses berjalan: kirim di putaran berikutnya.
        if (!sameData(merged, remote)) schedule()
      })
      const now = githubStore.get()
      if (now && sameTarget(now, cfg)) githubStore.set({ ...now, lastSync: Date.now() })
      setStatus({ state: 'idle' })
    } catch (e) {
      setStatus({ state: 'error', error: (e as Error).message })
      if (e instanceof OfflineError) schedule(60_000)
    }
  })().finally(() => { running = null })
  return running
}

function schedule(delay = 4000): void {
  clearTimeout(timer)
  timer = window.setTimeout(() => { timer = 0; if (githubStore.get()?.auto) void syncNow() }, delay)
}

export function clearSyncError(): void { setStatus({ state: 'idle' }) }

/** Sinkron otomatis: saat dibuka, 4 detik setelah perubahan, saat ditinggalkan, saat online lagi, dan saat kembali. */
export function startAutoSync(): void {
  const auto = () => { if (githubStore.get()?.auto && navigator.onLine) void syncNow() }
  dataStore.subscribe(() => { if (!applying && githubStore.get()?.auto) schedule() })
  window.addEventListener('online', auto)
  document.addEventListener('visibilitychange', () => {
    // Di HP aplikasi bisa langsung dimatikan setelah ditinggalkan, jadi perubahan yang menunggu dikirim sekarang.
    if (document.visibilityState === 'hidden') { if (timer) auto(); return }
    const last = githubStore.get()?.lastSync ?? 0
    if (document.visibilityState === 'visible' && Date.now() - last > 5 * 60_000) auto()
  })
  auto()
}
