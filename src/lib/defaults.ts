import type { Account, Category, ColorKey, Data, Kind } from './types'

// ID bawaan dibuat tetap dan updatedAt = 0, jadi dua perangkat baru tidak menghasilkan
// rekening ganda saat digabung, dan perubahan pengguna selalu menang atas bawaan.
const account = (id: string, name: string, color: ColorKey, order: number): Account =>
  ({ id: `acc-${id}`, name, color, initial: 0, order, updatedAt: 0 })
const category = (kind: Kind) => ([id, name, icon]: string[], order: number): Category =>
  ({ id: `cat-${id}`, name, icon, kind, order, updatedAt: 0 })

export const ACCOUNT_PRESETS = [
  'BRI', 'BNI', 'BSI', 'CIMB Niaga', 'Permata', 'Jago', 'SeaBank', 'Jenius', 'blu', 'OVO', 'ShopeePay', 'LinkAja',
]

export function makeDefaults(): Data {
  return {
    version: 1,
    // Urutan warna ini lolos uji buta warna untuk segmen yang bersebelahan.
    accounts: [
      account('mandiri', 'Mandiri', 'yellow', 0),
      account('bca', 'BCA', 'blue', 1),
      account('flip', 'Flip', 'orange', 2),
      account('dana', 'DANA', 'aqua', 3),
      account('gopay', 'GoPay', 'violet', 4),
      account('tunai', 'Tunai', 'green', 5),
    ],
    categories: [
      ...[
        ['makan', 'Makan & minum', 'utensils'],
        ['dapur', 'Belanja dapur', 'basket'],
        ['transport', 'Transportasi', 'car'],
        ['rumah', 'Kos & rumah', 'home'],
        ['tagihan', 'Listrik, air & internet', 'zap'],
        ['pulsa', 'Pulsa & paket data', 'phone'],
        ['belanja', 'Belanja', 'bag'],
        ['hiburan', 'Hiburan', 'film'],
        ['langganan', 'Langganan', 'repeat'],
        ['kesehatan', 'Kesehatan', 'heart'],
        ['pendidikan', 'Pendidikan', 'book'],
        ['keluarga', 'Keluarga', 'users'],
        ['sedekah', 'Sedekah & donasi', 'gift'],
        ['cicilan', 'Cicilan & utang', 'card'],
        ['admin', 'Biaya admin', 'receipt'],
        ['lain-keluar', 'Lainnya', 'dots'],
      ].map(category('expense')),
      ...[
        ['gaji', 'Gaji', 'briefcase'],
        ['proyek', 'Freelance & proyek', 'laptop'],
        ['usaha', 'Usaha & jualan', 'store'],
        ['bonus', 'Bonus & THR', 'sparkles'],
        ['kiriman', 'Kiriman & hadiah', 'gift'],
        ['investasi', 'Bunga & investasi', 'trending'],
        ['refund', 'Cashback & refund', 'undo'],
        ['lain-masuk', 'Lainnya', 'dots'],
      ].map(category('income')),
    ],
    txs: [],
    plans: [],
    profile: { name: '', updatedAt: 0 },
  }
}
