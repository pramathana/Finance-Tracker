const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISO(new Date())
export const monthKey = (iso: string) => iso.slice(0, 7)

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number)
  return toISO(new Date(y, m - 1 + n, 1)).slice(0, 7)
}

export function isValidISO(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number)
  return toISO(new Date(y, m - 1, d)) === s
}

const local = (iso: string) => {
  const [y, m, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const formatMonth = (month: string) => local(month).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
export const formatMonthShort = (month: string) => local(month).toLocaleDateString('id-ID', { month: 'short' })
export const formatDate = (iso: string) => local(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

export function formatDay(iso: string): string {
  const today = new Date()
  if (iso === toISO(today)) return 'Hari ini'
  if (iso === toISO(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))) return 'Kemarin'
  return local(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export function greeting(h = new Date().getHours()): string {
  if (h >= 4 && h < 11) return 'Selamat pagi'
  if (h >= 11 && h < 15) return 'Selamat siang'
  if (h >= 15 && h < 18) return 'Selamat sore'
  return 'Selamat malam'
}
