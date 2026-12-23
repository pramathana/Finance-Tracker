import { parseBackup } from './backup'
import { mergeData } from './merge'
import { browserFetch, OfflineError, SignInError, type Fetch, type Remote } from './remote'
import type { Data } from './types'

/** Izin paling sempit: hanya file yang dibuat aplikasi ini, bukan isi Drive lainnya. */
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file'
export const DRIVE_FOLDER = 'Finance Tracker'
export const DRIVE_FILE = 'finance-tracker.json'

const API = 'https://www.googleapis.com/drive/v3'
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'
const FOLDER_TYPE = 'application/vnd.google-apps.folder'

/* ---------- Masuk ---------- */

/** Halaman masuk Google. `silent` hanya memperbarui izin lama, tanpa menampilkan apa pun. */
export function authUrl(o: { clientId: string; redirectUri: string; state: string; hint?: string; silent?: boolean }): string {
  const q = new URLSearchParams({
    client_id: o.clientId, redirect_uri: o.redirectUri, response_type: 'token', scope: DRIVE_SCOPE, state: o.state,
    prompt: o.silent ? 'none' : o.hint ? '' : 'select_account',
    ...(o.hint ? { login_hint: o.hint } : {}),
  })
  if (!q.get('prompt')) q.delete('prompt')
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`
}

export interface Callback { state: string; token?: string; expiresIn: number; granted: boolean; error?: string }

/** Membaca jawaban Google dari alamat (#access_token=… atau #error=…). null kalau bukan jawaban login. */
export function parseCallback(hash: string): Callback | null {
  const q = new URLSearchParams(hash.replace(/^#/, ''))
  const state = q.get('state'), token = q.get('access_token') ?? undefined, error = q.get('error') ?? undefined
  if (!state || (!token && !error)) return null
  return { state, token, error, expiresIn: Number(q.get('expires_in')) || 0, granted: (q.get('scope') ?? '').split(' ').includes(DRIVE_SCOPE) }
}

/* ---------- Drive ---------- */

async function call(token: string, f: Fetch, url: string, init: RequestInit = {}): Promise<Response> {
  let r: Response
  try {
    r = await f(url, { ...init, cache: 'no-store', headers: { ...init.headers, Authorization: `Bearer ${token}` } })
  } catch {
    throw new OfflineError('Tidak bisa menghubungi Google Drive. Cek koneksi internet, lalu coba lagi.')
  }
  if (r.ok || r.status === 404) return r
  const reason: string = await r.json().then((j) => j?.error?.errors?.[0]?.reason ?? '', () => '')
  if (r.status === 401 || /insufficient|appNotAuthorized/i.test(reason)) throw new SignInError('Izin Google sudah habis. Masuk lagi untuk melanjutkan sinkron.')
  if (/storageQuota/i.test(reason)) throw new Error('Penyimpanan Google Drive penuh. Kosongkan sedikit ruang, lalu sinkronkan lagi.')
  if (r.status === 429 || /rateLimit/i.test(reason)) throw new OfflineError('Google Drive sedang sibuk. Akan dicoba lagi sebentar lagi.')
  if (/accessNotConfigured/i.test(reason)) throw new Error('Google Drive API belum diaktifkan di proyek Google Cloud aplikasi ini.')
  if (r.status >= 500) throw new OfflineError('Google Drive sedang gangguan. Akan dicoba lagi sebentar lagi.')
  throw new Error(`Google Drive menolak permintaan (kode ${r.status}${reason && `, ${reason}`}).`)
}

/** Email akun yang sedang masuk, supaya pengguna tahu datanya disimpan di mana. */
export async function fetchEmail(token: string, f: Fetch = browserFetch): Promise<string> {
  const r = await call(token, f, `${API}/about?fields=user(emailAddress)`)
  const email = (await r.json())?.user?.emailAddress
  if (typeof email !== 'string') throw new Error('Google tidak mengirim alamat akunnya. Coba masuk lagi.')
  return email
}

interface Meta { id: string; headRevisionId?: string; trashed?: boolean }
interface Tag { id: string; rev?: string; extra: string[] }

/**
 * Data sebagai satu file JSON di folder "Finance Tracker".
 * `knownId`: hasil pencarian Drive bisa terlambat setelah file dibuat, jadi id-nya diingat supaya tidak dibuat dua kali.
 */
export function driveRemote(token: string, knownId: string | undefined, onId: (id: string) => void, f: Fetch = browserFetch): Remote {
  const json = async (url: string, init?: RequestInit) => {
    const r = await call(token, f, url, init)
    if (!r.ok) throw new Error('Folder Finance Tracker di Google Drive tidak ditemukan. Coba sinkronkan lagi.')
    return r.json()
  }
  const find = async (role: string): Promise<Meta[]> => {
    const q = `appProperties has { key='financeTracker' and value='${role}' } and trashed=false`
    const r = await json(`${API}/files?${new URLSearchParams({ q, orderBy: 'createdTime', pageSize: '20', fields: 'files(id,headRevisionId)' })}`)
    return r.files ?? []
  }
  const meta = async (id: string): Promise<Meta | null> => {
    const r = await call(token, f, `${API}/files/${id}?fields=id,headRevisionId,trashed`)
    if (r.status === 404) return null
    const m: Meta = await r.json()
    return m.trashed ? null : m
  }
  const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

  return {
    async read() {
      const files = await find('data')
      if (knownId && !files.some((x) => x.id === knownId)) {
        const known = await meta(knownId)
        if (known) files.push(known)
      }
      let data: Data | null = null
      const readable: Meta[] = []
      for (const file of files) {
        const r = await call(token, f, `${API}/files/${file.id}?alt=media`)
        if (r.status === 404) continue
        let one: Data
        try {
          one = parseBackup(await r.text())
        } catch (e) {
          throw new Error(`File ${DRIVE_FILE} di Google Drive rusak atau pernah diubah, jadi tidak ditimpa. ${(e as Error).message}`)
        }
        data = data ? mergeData(data, one) : one
        readable.push(file)
      }
      if (!data) return null
      // Dua perangkat bisa membuat file bersamaan. Isinya digabung ke file tertua, sisanya dibuang setelah tersimpan.
      const [main, ...rest] = readable
      onId(main.id)
      return { data, untidy: rest.length > 0, tag: JSON.stringify({ id: main.id, rev: main.headRevisionId, extra: rest.map((x) => x.id) } satisfies Tag) }
    },

    async write(data, rawTag) {
      const content = JSON.stringify(data)
      if (!rawTag) {
        const folder = (await find('folder'))[0]?.id
          ?? (await json(`${API}/files?fields=id`, post({ name: DRIVE_FOLDER, mimeType: FOLDER_TYPE, appProperties: { financeTracker: 'folder' } }))).id
        const cut = `ft${crypto.randomUUID()}`
        const about = JSON.stringify({ name: DRIVE_FILE, parents: [folder], appProperties: { financeTracker: 'data' }, description: 'Data aplikasi Finance Tracker. Jangan diubah atau dihapus.' })
        const made = await json(`${UPLOAD}?uploadType=multipart&fields=id`, {
          method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${cut}` },
          body: `--${cut}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${about}\r\n--${cut}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${cut}--`,
        })
        onId(made.id)
        return true
      }
      const tag: Tag = JSON.parse(rawTag)
      // Drive tidak punya "tulis kalau belum berubah", jadi versinya dicek tepat sebelum menulis.
      // Kalau tetap keduluan, data tidak hilang: tiap perangkat menyimpan salinan penuh dan menggabungkannya lagi.
      const now = await meta(tag.id)
      if (!now || now.headRevisionId !== tag.rev) return false
      const r = await call(token, f, `${UPLOAD}/${tag.id}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content })
      if (r.status === 404) return false
      for (const id of tag.extra) await call(token, f, `${API}/files/${id}?fields=id`, { ...post({ trashed: true }), method: 'PATCH' })
      return true
    },
  }
}
