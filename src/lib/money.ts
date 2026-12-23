export const MAX_AMOUNT = 999_999_999_999_999
const id = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export const formatNumber = (n: number) => id.format(n)
export const formatRp = (n: number) => `${n < 0 ? '-' : ''}Rp${id.format(Math.abs(n))}`

/** Ringkas untuk label grafik: 45 rb, 1,3 jt, 2 M. */
export function formatShort(n: number): string {
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'M'], [1e6, 'jt'], [1e3, 'rb']]
  const abs = Math.abs(n)
  for (let i = 0; i < units.length; i++) {
    const [size, label] = units[i]
    // Ambang dipotong sedikit supaya 999.960 menjadi "1 jt", bukan "1.000 rb".
    if (abs >= size * 0.99995) {
      return `${n < 0 ? '-' : ''}${(abs / size).toLocaleString('id-ID', { maximumFractionDigits: size === 1e3 ? 0 : 1 })} ${label}`
    }
  }
  return id.format(n)
}

export const groupDigits = (digits: string) => digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, '.')

const SUFFIX: Record<string, number> = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, m: 1e9, miliar: 1e9 }

/** Membaca "25.000", "Rp 25.000", "50rb", "1,5jt". Null kalau bukan nominal yang sah. */
export function parseAmount(input: string): number | null {
  const m = input.toLowerCase().replace(/rp|\s/g, '').match(/^(\d[\d.,]*?)(rb|ribu|k|jt|juta|m|miliar)?$/)
  if (!m) return null
  let num = m[1]
  if (m[2]) {
    num = num.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
    if (!/^\d+(\.\d+)?$/.test(num)) return null
  } else {
    num = num.replace(/,\d{0,2}$/, '')
    // "1.5" tanpa satuan itu ambigu (1,5 juta? 15?), jadi ditolak, bukan ditebak.
    if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(num)) return null
    num = num.replace(/\./g, '')
  }
  const n = Math.round(Number(num) * (m[2] ? SUFFIX[m[2]] : 1))
  return n > 0 && n <= MAX_AMOUNT ? n : null
}

/** Merapikan isian nominal sambil diketik, tanpa mengganggu orang yang sedang menulis "1,5jt" atau "1.5jt". */
export function formatTyping(raw: string, prev: string): string {
  const s = raw.replace(/^\s*rp\.?\s*/i, '')
  if (/[a-z,]/i.test(s)) return s
  const growing = s.length > prev.length
  if (growing && (/\d\.$/.test(s) || (/\.\d{1,2}$/.test(s) && /\.\d?$/.test(prev)))) return s
  return groupDigits(s.replace(/\D/g, '').slice(0, 15))
}
