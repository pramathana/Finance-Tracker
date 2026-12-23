import { Check, Cloud, ExternalLink, RefreshCw, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { GOOGLE_CLIENT_ID } from '../config'
import { checkRepo, dataPath, DEFAULT_FOLDER, normalizeFolder, normalizeRepo } from '../lib/github'
import { DRIVE_FILE, DRIVE_FOLDER } from '../lib/google'
import { alive } from '../lib/ledger'
import { connectionStore, setSettings, useConnection, useData, useSettings, type Connection } from '../store'
import { clearSyncError, disconnect, disconnectAndClear, signIn, syncNow, connectAccount, useSyncStatus } from '../sync'
import { attempt, ConfirmDialog, Dialog, Field, Segmented, Switch, toast } from './kit'

const time = (t: number) => new Date(t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function ErrorLine() {
  const status = useSyncStatus()
  return status.state === 'error' ? <p className="error" role="alert"><TriangleAlert size={14} aria-hidden />{status.error}</p> : null
}

function Connected({ c }: { c: Connection }) {
  const status = useSyncStatus(), google = c.kind === 'google'
  const [leaving, setLeaving] = useState(false)
  const bad = status.state === 'error' || status.state === 'signin'
  return (
    <>
      <div className="sync-status">
        <span className={`tx-icon ${bad ? 'bad' : ''}`}>
          {status.state === 'syncing' ? <RefreshCw size={18} className="spin" aria-hidden /> : bad ? <TriangleAlert size={18} aria-hidden /> : <Check size={18} aria-hidden />}
        </span>
        <span>
          <b>{google ? c.email : c.repo}</b>
          <small>{google ? `Google Drive, folder ${DRIVE_FOLDER}` : dataPath(c)}</small>
          <small role="status">{status.state === 'syncing' ? 'Menyinkronkan…' : c.lastSync ? `Terakhir sinkron ${time(c.lastSync)}` : 'Belum pernah sinkron'}</small>
        </span>
      </div>
      <ErrorLine />
      {status.state === 'signin' && <p className="hint">Google meminta kamu masuk lagi. Catatanmu aman di perangkat ini dan akan dikirim setelah masuk.</p>}
      <Switch label="Sinkron otomatis" hint="Setiap ada perubahan dan saat aplikasi dibuka." checked={c.auto} onChange={(auto) => { connectionStore.set({ ...c, auto }); if (auto) void syncNow() }} />
      <div className="actions">
        <button type="button" className="btn ghost warn" onClick={() => setLeaving(true)}>Putuskan</button>
        {google && status.state === 'signin'
          ? <button type="button" className="btn solid grow" onClick={() => signIn({ hint: c.email })}>Masuk lagi</button>
          : <button type="button" className="btn solid grow" disabled={status.state === 'syncing'} onClick={() => void syncNow()}><RefreshCw size={16} aria-hidden />Sinkronkan sekarang</button>}
      </div>
      {leaving && (google ? <LeaveGoogle email={c.email} onClose={() => setLeaving(false)} /> : (
        <ConfirmDialog title="Putuskan GitHub?" confirm="Putuskan" onClose={() => setLeaving(false)} onConfirm={disconnect}>
          <p>Token dihapus dari browser ini. Data di sini dan file {dataPath(c)} di repo tetap ada.</p>
        </ConfirmDialog>
      ))}
    </>
  )
}

function LeaveGoogle({ email, onClose }: { email: string; onClose: () => void }) {
  const [clear, setClear] = useState(false), [busy, setBusy] = useState(false)
  const leave = async () => {
    if (!clear) { disconnect(); return onClose() }
    setBusy(true)
    const done = await disconnectAndClear()
    setBusy(false)
    if (done) { toast('Akun diputus dan catatan di perangkat ini dihapus'); onClose() }
    else { toast('Belum dihapus: catatan terakhir belum terkirim ke Google Drive. Sinkronkan dulu, lalu ulangi.', { tone: 'error' }); onClose() }
  }
  return (
    <Dialog title="Putuskan Google Drive?" size="sm" onClose={onClose}>
      <div className="stack">
        <div className="prose"><p>Catatan di Google Drive <b>{email}</b> tetap ada. Kamu bisa menyambungkannya lagi kapan saja.</p></div>
        <Switch label="Hapus juga catatan di perangkat ini" hint="Pilih ini kalau perangkatnya dipakai bersama orang lain." checked={clear} onChange={setClear} />
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Batal</button>
          <button type="button" className="btn danger grow" disabled={busy} onClick={() => void leave()}>{busy ? 'Mengirim catatan terakhir…' : clear ? 'Putuskan dan hapus' : 'Putuskan'}</button>
        </div>
      </div>
    </Dialog>
  )
}

function GooglePanel() {
  const busy = useSyncStatus().state === 'syncing'
  return (
    <div className="stack">
      <p>Catatanmu disimpan di Google Drive milikmu sendiri, dan sama di HP maupun laptop.</p>
      <ErrorLine />
      <button type="button" className="btn solid lg" disabled={busy} onClick={() => signIn()}><Cloud size={18} aria-hidden />{busy ? 'Menyambungkan…' : 'Sambungkan Google Drive'}</button>
      <p className="hint">
        Kalau Google bertanya, izinkan aksesnya. Aplikasi ini hanya bisa membuka file {DRIVE_FILE} yang dibuatnya sendiri, bukan file lain di Drive-mu. <a href="./privasi.html">Kebijakan privasi</a>
      </p>
    </div>
  )
}

function GitHubPanel() {
  const [repo, setRepo] = useState(''), [token, setToken] = useState('')
  const [folder, setFolder] = useState(DEFAULT_FOLDER)
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)

  const connect = async () => {
    const name = normalizeRepo(repo)
    if (!name) return setError('Tulis repo dengan format namamu/nama-repo.')
    const dir = normalizeFolder(folder)
    if (dir === null) return setError('Nama folder hanya boleh berisi huruf, angka, spasi, titik, - dan _.')
    if (!token.trim()) return setError('Tempel token GitHub-nya.')
    setError(''); setBusy(true)
    try {
      await checkRepo({ repo: name, token: token.trim() })
      if (!attempt(() => connectionStore.set({ kind: 'github', repo: name, folder: dir, token: token.trim(), auto: true }))) return
      await syncNow()
    } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void connect() }}>
      <p>Simpan data di repo private milikmu. Di perangkat lain, isi repo dan folder yang sama.</p>
      <ol className="steps">
        <li><a href="https://github.com/new" target="_blank" rel="noreferrer">Buat repo baru<ExternalLink size={13} aria-hidden /></a> dan pilih <b>Private</b>, atau pakai repo private yang sudah ada.</li>
        <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">Buat token<ExternalLink size={13} aria-hidden /></a> khusus repo itu, dengan izin <b>Contents: Read and write</b>.</li>
        <li>Isi di bawah, lalu klik Hubungkan.</li>
      </ol>
      <Field label="Repo">{(id) => <input id={id} className="input" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="namamu/data-keuangan" autoCapitalize="none" autoComplete="off" spellCheck={false} />}</Field>
      <Field label="Folder di repo" hint="Dibuat otomatis kalau belum ada. Kosongkan untuk menyimpan di halaman depan repo.">
        {(id) => <input id={id} className="input" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="tanpa folder" autoCapitalize="none" autoComplete="off" spellCheck={false} />}
      </Field>
      <Field label="Token" error={error} hint="Tersimpan hanya di browser ini, dan tidak ikut ke file cadangan.">
        {(id) => <input id={id} className="input" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" autoComplete="off" />}
      </Field>
      <button className="btn solid" disabled={busy}>{busy ? 'Menghubungkan…' : 'Hubungkan'}</button>
    </form>
  )
}

export function SyncSection() {
  const c = useConnection()
  const [via, setVia] = useState<'google' | 'github'>(GOOGLE_CLIENT_ID ? 'google' : 'github')
  return (
    <section className="panel glass stack">
      <header className="panel-head"><h2>Sinkron data</h2></header>
      {c ? <Connected c={c} /> : (
        <>
          {GOOGLE_CLIENT_ID && <Segmented label="Simpan data di" value={via} onChange={setVia} options={[{ value: 'google', label: 'Google Drive' }, { value: 'github', label: 'GitHub' }]} />}
          {via === 'google' ? <GooglePanel /> : <GitHubPanel />}
        </>
      )}
    </section>
  )
}

/** Muncul kalau akun Google yang masuk bukan pemilik catatan di perangkat ini. */
export function AccountChoice() {
  const status = useSyncStatus(), data = useData()
  if (status.state !== 'choose') return null
  const { account, owner } = status, count = alive(data.txs).length
  return (
    <Dialog title="Akun Google berbeda" size="sm" onClose={clearSyncError}>
      <div className="stack">
        <div className="prose">
          <p>Perangkat ini berisi {count} transaksi milik <b>{owner}</b>, sedangkan kamu masuk sebagai <b>{account.email}</b>.</p>
          <p><b>Pakai catatan akun ini</b> mengganti isi perangkat dengan catatan dari {account.email}. Transaksi {owner} yang belum tersinkron akan hilang dari perangkat ini.</p>
          <p><b>Gabungkan</b> memasukkan {count} transaksi itu ke Google Drive {account.email}.</p>
        </div>
        <button type="button" className="btn solid" onClick={() => void connectAccount(account, true)}>Pakai catatan akun ini</button>
        <div className="actions">
          <button type="button" className="btn soft grow" onClick={() => void connectAccount(account)}>Gabungkan</button>
          <button type="button" className="btn ghost" onClick={clearSyncError}>Batal</button>
        </div>
      </div>
    </Dialog>
  )
}

/** Pengingat di Dashboard, supaya orang awam tidak perlu mencari-cari di Setting. */
export function SyncBanner() {
  const c = useConnection(), status = useSyncStatus(), data = useData(), { syncHintHidden } = useSettings()
  if (!GOOGLE_CLIENT_ID) return null
  if (c?.kind === 'google' && status.state === 'signin') {
    return (
      <section className="banner glass" role="status">
        <Cloud size={20} aria-hidden /><p>Masuk lagi ke Google supaya catatan terbarumu ikut tersimpan di Drive.</p>
        <button type="button" className="btn solid" onClick={() => signIn({ hint: c.email })}>Masuk lagi</button>
      </section>
    )
  }
  if (c || syncHintHidden || !alive(data.txs).length) return null
  return (
    <section className="banner glass">
      <Cloud size={20} aria-hidden /><p>Catatanmu baru tersimpan di perangkat ini. Simpan juga di Google Drive supaya tidak hilang.</p>
      <div className="row">
        <a className="btn solid" href="#/setting">Atur sekarang</a>
        <button type="button" className="btn ghost" onClick={() => setSettings({ syncHintHidden: true })}>Nanti saja</button>
      </div>
    </section>
  )
}
