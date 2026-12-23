export type Kind = 'income' | 'expense'
export type TxType = Kind | 'transfer'
export type ColorKey = 'yellow' | 'blue' | 'orange' | 'aqua' | 'violet' | 'green' | 'magenta' | 'red'

/** Semua catatan punya cap waktu supaya dua perangkat bisa digabung tanpa saling menimpa. */
export interface Rec {
  id: string
  updatedAt: number
  /** Terisi = sudah dihapus. Catatan tetap disimpan agar penghapusan ikut tersinkron. */
  deletedAt?: number
}

export interface Account extends Rec {
  name: string
  color: ColorKey
  /** Saldo sebelum transaksi apa pun dicatat. */
  initial: number
  order: number
}

export interface Category extends Rec {
  name: string
  kind: Kind
  icon: string
  order: number
}

export interface Tx extends Rec {
  type: TxType
  amount: number
  /** YYYY-MM-DD, tanggal lokal. */
  date: string
  accountId: string
  toAccountId?: string
  categoryId?: string
  note: string
  createdAt: number
}

export interface Profile {
  name: string
  avatar?: string
  updatedAt: number
}

export interface Data {
  version: 1
  accounts: Account[]
  categories: Category[]
  txs: Tx[]
  profile: Profile
}
