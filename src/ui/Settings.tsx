import { Camera, Check, Download, ExternalLink, Monitor, Moon, Plus, RefreshCw, Share, Smartphone, Sun, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { applyImport, parseBackup, toCSV } from '../lib/backup'
import { todayISO } from '../lib/dates'
import { checkRepo, dataPath, DEFAULT_FOLDER, normalizeFolder, normalizeRepo } from '../lib/github'
import { alive, ordered } from '../lib/ledger'
import type { Category, Data, Kind } from '../lib/types'
import { install, useInstall } from '../install'
import { dataStore, githubStore, remove, resetEverything, save, saveProfile, setSettings, useData, useGitHub, useSettings } from '../store'
import { clearSyncError, syncNow, useSyncStatus } from '../sync'
import { CategoryIcon } from './icons'
import { download, downloadBackup } from './download'
import { attempt, ConfirmDialog, Dialog, Field, Segmented, Switch, toast } from './kit'
import { CategoryDialog } from './TxForm'

/** Potong tengah lalu kecilkan jadi 192px, supaya data tetap ringan untuk disinkronkan. */
async function toAvatar(file: File): Promise<string> {
  const img = await createImageBitmap(file)
  const side = Math.min(img.width, img.height), c = document.createElement('canvas')
  c.width = c.height = 192
  c.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192)
  return c.toDataURL('image/webp', 0.82)
}

export function Avatar({ size }: { size: number }) {
  const { profile } = useData()
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {profile.avatar ? <img src={profile.avatar} alt="" /> : (profile.name.trim()[0] ?? '?').toUpperCase()}
    </span>
  )
}

function InstallRow() {
  const mode = useInstall()
  if (!mode) return null
  return (
    <div className="setting-row">
      <span>
        <b>Pasang aplikasi</b>
        <small>{mode === 'ios' ? <>Buka di Safari, ketuk Bagikan <Share size={13} aria-label="ikon Bagikan" />, lalu pilih Tambah ke Layar Utama.</> : 'Tampil di layar utama dan bisa dibuka tanpa internet.'}</small>
      </span>
      {mode === 'button' && <button type="button" className="btn solid" onClick={() => void install()}><Smartphone size={16} aria-hidden />Pasang</button>}
    </div>
  )
}

function ProfileSection() {
  const { profile } = useData(), settings = useSettings()
  const file = useRef<HTMLInputElement>(null)
  return (
    <section className="panel glass stack">
      <header className="panel-head"><h2>Profil & tampilan</h2></header>
      <div className="profile">
        <Avatar size={72} />
        <div className="row">
          <button type="button" className="btn soft" onClick={() => file.current?.click()}><Camera size={16} aria-hidden />{profile.avatar ? 'Ganti foto' : 'Pasang foto'}</button>
          {profile.avatar && <button type="button" className="btn ghost" onClick={() => attempt(() => saveProfile({ name: profile.name }))}>Hapus foto</button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try { const avatar = await toAvatar(f); attempt(() => saveProfile({ name: dataStore.get().profile.name, avatar })) } catch { toast('File itu bukan gambar yang bisa dibaca. Coba JPG atau PNG.', { tone: 'error' }) }
          }} />
        </div>
      </div>
      <Field label="Nama panggilan" hint="Tersimpan otomatis.">
        {(id) => <input id={id} className="input" value={profile.name} maxLength={40} placeholder="Dipakai untuk menyapa di Dashboard" autoComplete="nickname"
          onChange={(e) => attempt(() => saveProfile({ ...profile, name: e.target.value }))} />}
      </Field>
      <div className="field">
        <span className="label">Tema</span>
        <Segmented label="Tema" value={settings.theme} onChange={(theme) => setSettings({ theme })} options={[
          { value: 'light', label: 'Terang', icon: <Sun size={16} aria-hidden /> },
          { value: 'dark', label: 'Gelap', icon: <Moon size={16} aria-hidden /> },
          { value: 'system', label: 'Ikuti sistem', icon: <Monitor size={16} aria-hidden /> },
        ]} />
      </div>
      <Switch label="Sembunyikan nominal" hint="Semua angka diganti titik. Berguna saat membuka di tempat umum." checked={settings.hideAmounts} onChange={(hideAmounts) => setSettings({ hideAmounts })} />
      <InstallRow />
    </section>
  )
}

function CategoryManager() {
  const data = useData()
  const [kind, setKind] = useState<Kind>('expense')
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const del = (c: Category) => {
    if (!attempt(() => remove('categories', [c.id]))) return
    toast(`Kategori ${c.name} dihapus`, { action: { label: 'Urungkan', run: () => attempt(() => save('categories', c)) } })
    setEditing(null)
  }
  const used = editing && editing !== 'new' ? alive(data.txs).filter((t) => t.categoryId === editing.id).length : 0
  return (
    <div className="field">
      <span className="label">Kategori</span>
      <Segmented label="Jenis kategori" value={kind} onChange={setKind} options={[{ value: 'expense', label: 'Outcome' }, { value: 'income', label: 'Income' }]} />
      <div className="category-chips">
        {ordered(data.categories.filter((c) => c.kind === kind)).map((c) => (
          <button key={c.id} type="button" className="category-chip" onClick={() => setEditing(c)}><CategoryIcon icon={c.icon} size={16} />{c.name}</button>
        ))}
        <button type="button" className="category-chip add" onClick={() => setEditing('new')}><Plus size={16} aria-hidden />Kategori baru</button>
      </div>
      <p className="hint">Pilih kategori untuk mengubah atau menghapusnya. Transaksi lama tetap menyimpan nama kategorinya.</p>
      {editing === 'new' && <CategoryDialog kind={kind} onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && (
        <CategoryDialog kind={kind} category={editing} onClose={() => setEditing(null)} footer={
          <button type="button" className="btn ghost warn" onClick={() => del(editing)}><Trash2 size={16} aria-hidden />Hapus{used > 0 && ` (${used} transaksi)`}</button>
        } />
      )}
    </div>
  )
}

function DataSection() {
  const data = useData()
  const file = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Data | null>(null)
  const count = alive(data.txs).length
  const restore = (mode: 'merge' | 'replace') => {
    if (backup && attempt(() => dataStore.set(applyImport(dataStore.get(), backup, mode, Date.now())))) toast('Cadangan dipulihkan')
    setBackup(null)
  }
  return (
    <section className="panel glass stack">
      <header className="panel-head"><h2>Data</h2></header>
      <CategoryManager />
      <div className="field">
        <span className="label">Cadangan</span>
        <p className="hint">{count} transaksi tersimpan di browser ini. Unduh cadangan sebelum membersihkan data browser atau ganti laptop.</p>
        <div className="row">
          <button type="button" className="btn soft" onClick={downloadBackup}><Download size={16} aria-hidden />Unduh cadangan</button>
          <button type="button" className="btn soft" onClick={() => file.current?.click()}><Upload size={16} aria-hidden />Pulihkan cadangan</button>
          <button type="button" className="btn soft" disabled={!count} onClick={() => download(`transaksi-${todayISO()}.csv`, toCSV(data), 'text/csv;charset=utf-8')}><Download size={16} aria-hidden />Ekspor ke Excel (CSV)</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try { setBackup(parseBackup(await f.text())) } catch (err) { toast((err as Error).message, { tone: 'error' }) }
          }} />
        </div>
      </div>
      {backup && (
        <Dialog title="Pulihkan cadangan" size="sm" onClose={() => setBackup(null)}>
          <div className="stack">
            <div className="prose">
              <p>Cadangan ini berisi {alive(backup.txs).length} transaksi dan {alive(backup.accounts).length} rekening.</p>
              <p><b>Gabungkan</b> menambahkan isinya ke data sekarang. <b>Ganti semua</b> menghapus {count} transaksi yang ada sekarang, lalu memakai isi cadangan.</p>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost warn" onClick={() => restore('replace')}>Ganti semua</button>
              <button type="button" className="btn solid grow" onClick={() => restore('merge')}>Gabungkan</button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  )
}

function GitHubSection() {
  const cfg = useGitHub(), status = useSyncStatus()
  const [repo, setRepo] = useState(''), [token, setToken] = useState('')
  const [folder, setFolder] = useState(DEFAULT_FOLDER)
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const connect = async () => {
    const name = normalizeRepo(repo)
    if (!name) return setError('Tulis repo dengan format namamu/nama-repo.')
    const dir = normalizeFolder(folder)
    if (dir === null) return setError('Nama folder hanya boleh berisi huruf, angka, spasi, titik, - dan _.')
    if (!token.trim()) return setError('Tempel token GitHub-nya.')
    setError(''); setBusy(true)
    try {
      await checkRepo({ repo: name, token: token.trim() })
      if (!attempt(() => githubStore.set({ repo: name, folder: dir, token: token.trim(), auto: true }))) return
      setToken('')
      await syncNow()
    } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <section className="panel glass stack">
      <header className="panel-head"><h2>Sinkron GitHub</h2></header>
      {cfg ? (
        <>
          <div className="sync-status">
            <span className={`tx-icon ${status.state === 'error' ? 'bad' : ''}`}>
              {status.state === 'syncing' ? <RefreshCw size={18} className="spin" aria-hidden /> : status.state === 'error' ? <TriangleAlert size={18} aria-hidden /> : <Check size={18} aria-hidden />}
            </span>
            <span>
              <b>{cfg.repo}</b>
              <small>{dataPath(cfg)}</small>
              <small role="status">{status.state === 'syncing' ? 'Menyinkronkan…' : cfg.lastSync
                ? `Terakhir sinkron ${new Date(cfg.lastSync).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Belum pernah sinkron'}</small>
            </span>
          </div>
          {status.state === 'error' && <p className="error" role="alert"><TriangleAlert size={14} aria-hidden />{status.error}</p>}
          <Switch label="Sinkron otomatis" hint="Setiap ada perubahan dan saat aplikasi dibuka." checked={cfg.auto} onChange={(auto) => { githubStore.set({ ...cfg, auto }); if (auto) void syncNow() }} />
          <div className="actions">
            <button type="button" className="btn ghost warn" onClick={() => setLeaving(true)}>Putuskan</button>
            <button type="button" className="btn solid grow" disabled={status.state === 'syncing'} onClick={() => void syncNow()}><RefreshCw size={16} aria-hidden />Sinkronkan sekarang</button>
          </div>
          {leaving && (
            <ConfirmDialog title="Putuskan GitHub?" confirm="Putuskan" onClose={() => setLeaving(false)} onConfirm={() => { githubStore.set(null); clearSyncError() }}>
              <p>Token dihapus dari browser ini. Data di sini dan file {dataPath(cfg)} di repo tetap ada.</p>
            </ConfirmDialog>
          )}
        </>
      ) : (
        <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void connect() }}>
          <p className="hint">Simpan data di repo private milikmu, supaya aman dan sama di semua perangkat. Di perangkat lain, isi repo dan folder yang sama.</p>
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
      )}
    </section>
  )
}

function DangerSection() {
  const data = useData(), cfg = useGitHub()
  const [ask, setAsk] = useState<'txs' | 'all' | null>(null)
  const txs = alive(data.txs)
  const backupButton = <button type="button" className="btn soft" onClick={downloadBackup}><Download size={16} aria-hidden />Unduh cadangan dulu</button>
  return (
    <section className="panel glass danger-zone">
      <header className="panel-head"><h2>Zona berbahaya</h2></header>
      <div className="setting-row">
        <span><b>Hapus semua transaksi</b><small>Rekening, kategori, dan profil tetap ada. Saldo kembali ke saldo awal.</small></span>
        <button type="button" className="btn danger" disabled={!txs.length} onClick={() => setAsk('txs')}>Hapus transaksi</button>
      </div>
      <div className="setting-row">
        <span><b>Reset aplikasi</b><small>Mengosongkan browser ini seperti baru dipasang, termasuk koneksi GitHub.</small></span>
        <button type="button" className="btn danger" onClick={() => setAsk('all')}>Reset aplikasi</button>
      </div>
      {ask === 'txs' && (
        <ConfirmDialog title={`Hapus ${txs.length} transaksi?`} confirm="Hapus transaksi" typed="HAPUS" onClose={() => setAsk(null)}
          onConfirm={() => { if (attempt(() => remove('txs', txs.map((t) => t.id)))) toast('Semua transaksi dihapus') }}>
          <p>Semua income, outcome, dan pindah dana akan hilang{cfg && ', juga di repo dan perangkat lain setelah sinkron'}.</p>
          {backupButton}
        </ConfirmDialog>
      )}
      {ask === 'all' && (
        <ConfirmDialog title="Reset aplikasi?" confirm="Reset aplikasi" typed="RESET" onClose={() => setAsk(null)}
          onConfirm={() => { if (attempt(resetEverything)) { clearSyncError(); toast('Aplikasi sudah kembali seperti baru') } }}>
          <p>Transaksi, rekening, kategori, dan profil di browser ini dihapus. {cfg ? `Salinan di ${cfg.repo} tidak ikut terhapus dan bisa dihubungkan lagi.` : 'Tidak ada salinan lain, kecuali cadangan yang pernah kamu unduh.'}</p>
          {backupButton}
        </ConfirmDialog>
      )}
    </section>
  )
}

export function SettingsPage() {
  return (
    <>
      <header className="hero"><div><h1 className="title">Setting</h1></div></header>
      <div className="settings-grid">
        <div className="stack wide-gap"><ProfileSection /><GitHubSection /></div>
        <div className="stack wide-gap"><DataSection /><DangerSection /></div>
      </div>
    </>
  )
}
