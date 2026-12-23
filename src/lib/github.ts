import { parseBackup } from './backup'
import { mergeData, sameData } from './merge'
import type { Data } from './types'

/** folder kosong = halaman depan repo. */
export interface GitHubConfig { repo: string; token: string; folder?: string }
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>

/** Gagal karena jaringan, jadi layak dicoba lagi sendiri. */
export class OfflineError extends Error {}

const DATA_FILE = 'finance-tracker.json'
export const DEFAULT_FOLDER = 'finance-tracker'
export const dataPath = (cfg: Pick<GitHubConfig, 'folder'>) => (cfg.folder ? `${cfg.folder}/${DATA_FILE}` : DATA_FILE)
/** Dua koneksi menunjuk file yang sama? */
export const sameTarget = (a: GitHubConfig | null, b: GitHubConfig | null) => !!a && !!b && a.repo === b.repo && dataPath(a) === dataPath(b)
const API = 'https://api.github.com'
const browserFetch: Fetch = (url, init) => fetch(url, init)

export function normalizeRepo(input: string): string | null {
  const s = input.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/\/+$/, '').replace(/\.git$/, '')
  return /^[\w.-]+\/[\w.-]+$/.test(s) ? s : null
}

/** Merapikan nama folder. '' = tanpa folder, null = nama tidak sah. */
export function normalizeFolder(input: string): string | null {
  const parts = input.trim().split(/[\\/]+/).map((p) => p.trim()).filter(Boolean)
  return parts.every((p) => /^[\w .-]+$/.test(p) && !/^\.+$/.test(p) && p.toLowerCase() !== '.git') ? parts.join('/') : null
}

async function call(cfg: GitHubConfig, f: Fetch, path: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await f(`${API}${path}`, {
      ...init, cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${cfg.token}`, 'X-GitHub-Api-Version': '2022-11-28' },
    })
  } catch {
    throw new OfflineError('Tidak bisa menghubungi GitHub. Cek koneksi internet, lalu coba lagi.')
  }
}

function explain(status: number, res?: Response): Error {
  if (status === 429 || (status === 403 && (res?.headers.get('x-ratelimit-remaining') === '0' || res?.headers.has('retry-after')))) {
    return new Error('Terlalu sering menghubungi GitHub. Tunggu beberapa menit, lalu sinkronkan lagi.')
  }
  if (status === 401) return new Error('Token ditolak GitHub. Mungkin salah salin atau sudah kedaluwarsa. Buat token baru.')
  if (status === 403) return new Error('Token tidak punya izin menulis. Beri izin "Contents: Read and write" untuk repo ini.')
  if (status === 404) return new Error('Repo tidak ditemukan. Cek namanya, dan pastikan token diberi akses ke repo ini.')
  return new Error(`GitHub sedang bermasalah (kode ${status}). Coba lagi nanti.`)
}

/** Memastikan repo ada, bisa ditulis, dan private. */
export async function checkRepo(cfg: GitHubConfig, f: Fetch = browserFetch): Promise<void> {
  const r = await call(cfg, f, `/repos/${cfg.repo}`)
  if (!r.ok) throw explain(r.status, r)
  const repo = await r.json()
  if (!repo.private) throw new Error('Repo ini publik, jadi catatan keuanganmu bisa dibaca siapa saja. Ubah ke private dulu, lalu hubungkan lagi.')
  if (repo.permissions && !repo.permissions.push) throw explain(403)
}

function encode(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
const decode = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

const contentsUrl = (cfg: GitHubConfig) => `/repos/${cfg.repo}/contents/${dataPath(cfg).split('/').map(encodeURIComponent).join('/')}`

async function readRemote(cfg: GitHubConfig, f: Fetch): Promise<{ sha: string; data: Data } | null> {
  const r = await call(cfg, f, contentsUrl(cfg))
  if (r.status === 404) return null
  if (!r.ok) throw explain(r.status, r)
  let file = await r.json()
  const sha: string = file.sha
  // Di atas 1 MB, GitHub mengosongkan isi file di endpoint ini; ambil lewat blob.
  if (file.encoding !== 'base64') {
    const b = await call(cfg, f, `/repos/${cfg.repo}/git/blobs/${sha}`)
    if (!b.ok) throw explain(b.status, b)
    file = await b.json()
  }
  try {
    return { sha, data: parseBackup(decode(file.content)) }
  } catch (e) {
    throw new Error(`${dataPath(cfg)} di repo tidak bisa dibaca, jadi tidak ditimpa. ${(e as Error).message}`)
  }
}

/**
 * Tarik, gabungkan, lalu kirim. `getLocal` dipanggil ulang di setiap percobaan dan `apply` harus
 * menggabungkan (bukan menimpa), jadi catatan yang dibuat selama sinkron berjalan tidak hilang.
 */
export async function syncOnce(cfg: GitHubConfig, getLocal: () => Data, apply: (d: Data) => void, f: Fetch = browserFetch): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await readRemote(cfg, f)
    const merged = remote ? mergeData(getLocal(), remote.data) : getLocal()
    if (!remote || !sameData(merged, remote.data)) {
      const r = await call(cfg, f, contentsUrl(cfg), {
        method: 'PUT',
        body: JSON.stringify({ message: 'Sinkron data Finance Tracker', content: encode(JSON.stringify(merged)), ...(remote ? { sha: remote.sha } : {}) }),
      })
      // Perangkat lain baru saja menulis: ulangi dari versi terbaru.
      if (r.status === 409 || r.status === 422) continue
      if (!r.ok) throw explain(r.status, r)
    }
    apply(merged)
    return
  }
  throw new Error('Repo sedang ditulis perangkat lain. Coba sinkronkan lagi sebentar lagi.')
}
