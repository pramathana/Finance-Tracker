import { mergeData, sameData } from './merge'
import type { Data } from './types'

/** Tempat data disimpan di luar perangkat (GitHub atau Google Drive). */
export interface Remote {
  /** null = belum ada data di sana. `tag` menandai versi yang dibaca. `untidy` = harus ditulis ulang walau isinya sama. */
  read(): Promise<{ data: Data; tag: string; untidy?: boolean } | null>
  /** false = isinya sudah diubah perangkat lain sejak `tag`, jadi harus dibaca ulang. */
  write(data: Data, tag: string | null): Promise<boolean>
}

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>
export const browserFetch: Fetch = (url, init) => fetch(url, init)

/** Gagal karena jaringan, jadi layak dicoba lagi sendiri. */
export class OfflineError extends Error {}
/** Izin masuk habis atau dicabut, jadi pengguna perlu masuk lagi. */
export class SignInError extends Error {}

/**
 * Tarik, gabungkan, lalu kirim. `getLocal` dipanggil ulang di setiap percobaan dan `apply` harus
 * menggabungkan (bukan menimpa), jadi catatan yang dibuat selama sinkron berjalan tidak hilang.
 */
export async function syncOnce(remote: Remote, getLocal: () => Data, apply: (d: Data) => void): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const there = await remote.read()
    const merged = there ? mergeData(getLocal(), there.data) : getLocal()
    if ((!there || there.untidy || !sameData(merged, there.data)) && !(await remote.write(merged, there?.tag ?? null))) continue
    apply(merged)
    return
  }
  throw new Error('Data sedang ditulis perangkat lain. Coba sinkronkan lagi sebentar lagi.')
}
