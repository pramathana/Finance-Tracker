import { useSyncExternalStore } from 'react'

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

let prompt: InstallEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
// iPadOS menyamar sebagai Mac, tapi Mac tidak punya layar sentuh.
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** 'button': browser bisa memasang langsung. 'ios': harus lewat menu Bagikan. null: sudah terpasang atau tidak didukung. */
export const useInstall = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } },
    () => (installed() ? null : prompt ? 'button' : isApple() ? 'ios' : null))

export async function install(): Promise<void> {
  const p = prompt
  if (!p) return
  prompt = null // satu kejadian hanya bisa dipakai sekali
  await p.prompt()
  await p.userChoice
  emit()
}

export function startInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e as InstallEvent; emit() })
  window.addEventListener('appinstalled', () => { prompt = null; emit() })
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Mode offline tidak aktif:', e))
  }
  // Minta browser tidak membuang data saat memori HP penuh.
  if (installed()) void navigator.storage?.persist?.()
}
