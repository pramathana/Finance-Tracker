import { ChevronLeft, ChevronRight, TriangleAlert, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { addMonths, formatMonth, monthKey, todayISO } from '../lib/dates'
import { formatRp, formatShort, formatTyping, parseAmount } from '../lib/money'
import type { ColorKey } from '../lib/types'
import { useSettings } from '../store'

/** Panjang teks nominal, dipakai CSS untuk mengecilkan huruf saat angkanya panjang. */
export const fit = (text: string) => ({ '--len': Math.max(text.length, 8) }) as React.CSSProperties

/* Nominal: mengikuti pilihan "sembunyikan nominal". */
export function useMoney() {
  const { hideAmounts } = useSettings()
  return {
    full: (n: number) => (hideAmounts ? 'Rp••••••' : formatRp(n)),
    short: (n: number) => (hideAmounts ? '•••' : formatShort(n)),
    hidden: hideAmounts,
  }
}
export function Money({ value, sign }: { value: number; sign?: '+' | '-' }) {
  const m = useMoney()
  return <span className="money">{sign === '+' ? '+' : sign === '-' ? '\u2212' : ''}{m.full(value)}</span>
}

export const Dot = ({ color }: { color: ColorKey }) => <span className="dot" style={{ background: `var(--c-${color})` }} aria-hidden />

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (l) => { const m = matchMedia(query); m.addEventListener('change', l); return () => m.removeEventListener('change', l) },
    () => matchMedia(query).matches,
  )
}

const onClock = (l: () => void) => {
  const id = setInterval(l, 30_000)
  document.addEventListener('visibilitychange', l)
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', l) }
}
/** Tanggal hari ini yang ikut berganti saat aplikasi dibiarkan terbuka melewati tengah malam. */
export const useToday = () => useSyncExternalStore(onClock, todayISO)

/* Dialog bawaan browser: fokus terkunci dan Esc sudah ditangani. */
export function Dialog({ title, onClose, children, size = 'md' }: { title: string; onClose: () => void; children: ReactNode; size?: 'sm' | 'md' }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedOutside = useRef(false)
  const mounted = useRef(false)
  // Layout effect: ditutup sebelum elemennya dilepas, supaya browser mengembalikan fokus ke tombol pemicu.
  useLayoutEffect(() => {
    const d = ref.current!
    mounted.current = true
    if (!d.open) d.showModal()
    // showModal memindahkan fokus ke tombol pertama (Tutup), jadi arahkan ke isian utama.
    ;(d.querySelector<HTMLElement>('[data-autofocus]') ?? d).focus()
    return () => { mounted.current = false; d.close() }
  }, [])
  return (
    <dialog
      ref={ref} tabIndex={-1} className={`dialog glass ${size}`} aria-labelledby={titleId}
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose() } }}
      // Browser boleh menutup dialog sendiri (Esc dua kali, tombol kembali di HP); samakan keadaan aplikasi.
      onClose={(e) => { if (mounted.current && e.target === e.currentTarget) onClose() }}
      // Hanya menutup kalau tekan DAN lepas di luar, supaya menyeleksi teks tidak menutup dialog.
      onPointerDown={(e) => { pressedOutside.current = e.target === e.currentTarget }}
      onClick={(e) => { if (pressedOutside.current && e.target === e.currentTarget) onClose() }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function ConfirmDialog({ title, children, confirm, typed, tone = 'danger', onConfirm, onClose }: {
  title: string; children: ReactNode; confirm: string; typed?: string; tone?: 'danger' | 'solid'; onConfirm: () => void; onClose: () => void
}) {
  const [text, setText] = useState('')
  const ready = !typed || text.trim().toUpperCase() === typed
  return (
    <Dialog title={title} onClose={onClose} size="sm">
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ready) { onConfirm(); onClose() } }}>
        <div className="prose">{children}</div>
        {typed && (
          <Field label={`Ketik ${typed} untuk melanjutkan`}>
            {(id) => <input id={id} className="input" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" data-autofocus />}
          </Field>
        )}
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Batal</button>
          <button className={`btn ${tone}`} disabled={!ready}>{confirm}</button>
        </div>
      </form>
    </Dialog>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {error ? <p className="error" role="alert"><TriangleAlert size={14} aria-hidden />{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  )
}

/** Isian nominal. Nilainya teks mentah; baca dengan parseAmount. */
export function MoneyInput({ id, value, onChange, big, autoFocus, invalid, ref: outer }: {
  id?: string; value: string; onChange: (v: string) => void; big?: boolean; autoFocus?: boolean; invalid?: boolean; ref?: React.RefObject<HTMLInputElement | null>
}) {
  const inner = useRef<HTMLInputElement>(null)
  const ref = outer ?? inner
  const caret = useRef<number | null>(null)
  useLayoutEffect(() => {
    // Titik ribuan menggeser posisi, jadi kursor dikembalikan ke jumlah digit yang sama.
    if (caret.current === null || !ref.current) return
    let left = caret.current, i = 0
    while (left > 0 && i < value.length) if (value[i++] !== '.') left--
    ref.current.setSelectionRange(i, i)
    caret.current = null
  }, [value, ref])
  const parsed = /[a-z,]/i.test(value) ? parseAmount(value) : null
  return (
    <div className={`money-input ${big ? 'big' : ''}`}>
      <span aria-hidden>Rp</span>
      <input
        ref={ref} id={id} value={value} inputMode="numeric" autoComplete="off" placeholder="0" data-autofocus={autoFocus || undefined} aria-invalid={invalid || undefined}
        onChange={(e) => {
          const el = e.target, pos = el.selectionStart ?? el.value.length
          const next = formatTyping(el.value, value)
          if (next !== el.value) caret.current = el.value.slice(0, pos).replace(/\D/g, '').length
          onChange(next)
        }}
        onBlur={() => { if (parsed) onChange(formatTyping(String(parsed), '')) }}
      />
      {parsed ? <small>{formatRp(parsed)}</small> : null}
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T) => void; label: string
}) {
  const name = useId()
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.value} className={o.value === value ? 'on' : ''}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          {o.icon}{o.label}
        </label>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="switch-row">
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

export function MonthNav({ month, onChange, allowAll }: { month: string | null; onChange: (m: string | null) => void; allowAll?: boolean }) {
  const now = monthKey(todayISO())
  const cur = month ?? now
  return (
    <div className="month-nav">
      <button type="button" className="icon-btn" aria-label="Bulan sebelumnya" onClick={() => onChange(addMonths(cur, -1))} disabled={!month}><ChevronLeft size={18} /></button>
      <span aria-live="polite">{month ? formatMonth(month) : 'Semua waktu'}</span>
      <button type="button" className="icon-btn" aria-label="Bulan berikutnya" onClick={() => onChange(addMonths(cur, 1))} disabled={!month || month >= now}><ChevronRight size={18} /></button>
      {allowAll
        ? <button type="button" className="chip" onClick={() => onChange(month ? null : now)}>{month ? 'Semua waktu' : 'Per bulan'}</button>
        : month !== now && <button type="button" className="chip" onClick={() => onChange(now)}>Bulan ini</button>}
    </div>
  )
}

/* Pemberitahuan singkat dengan tombol urungkan. */
type Toast = { id: number; text: string; tone?: 'error'; action?: { label: string; run: () => void } }
let toasts: Toast[] = []
let seq = 0
const subs = new Set<() => void>()
const push = (t: Toast[]) => { toasts = t; subs.forEach((s) => s()) }
export function toast(text: string, opt: Pick<Toast, 'tone' | 'action'> = {}): void {
  const id = ++seq
  push([...toasts.slice(-1), { id, text, ...opt }])
  setTimeout(() => push(toasts.filter((t) => t.id !== id)), opt.action || opt.tone ? 7000 : 3500)
}
export function Toasts() {
  const items = useSyncExternalStore((l) => { subs.add(l); return () => { subs.delete(l) } }, () => toasts)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Popover naik ke lapisan teratas, jadi pesan tidak tertutup dialog yang sedang terbuka.
    const el = ref.current
    if (!el?.showPopover) return
    if (el.matches(':popover-open')) el.hidePopover()
    if (items.length) el.showPopover()
  }, [items])
  return (
    <div ref={ref} popover="manual" className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.tone ?? ''}`}>
          {t.tone && <TriangleAlert size={16} aria-hidden />}<span>{t.text}</span>
          {t.action && <button type="button" onClick={() => { t.action!.run(); push(toasts.filter((x) => x.id !== t.id)) }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  )
}

/** Menjalankan perubahan data; kalau penyimpanan browser penuh, beri tahu dan jangan anggap berhasil. */
export function attempt(run: () => void): boolean {
  try { run(); return true } catch {
    toast('Gagal menyimpan: penyimpanan browser penuh. Unduh cadangan di Setting, lalu hapus data lama.', { tone: 'error' })
    return false
  }
}
