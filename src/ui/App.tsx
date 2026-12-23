import { ArrowDownLeft, ArrowUpRight, LayoutGrid, Moon, PanelLeft, Plus, Settings as Gear, Sun } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { monthKey } from '../lib/dates'
import { setSettings, useData, useConnection, useSettings } from '../store'
import { useSyncStatus } from '../sync'
import { AccountDialog, AccountFormDialog } from './Accounts'
import { Dashboard } from './Dashboard'
import { DialogContext, type OpenDialog } from './dialogs'
import { Toasts, useMedia, useToday } from './kit'
import { Avatar, SettingsPage } from './Settings'
import { AccountChoice } from './SyncSection'
import { PlanDialog, TxDialog } from './TxForm'
import { TxPage } from './TxPage'

const NAV = [
  { path: '', label: 'Dashboard', Icon: LayoutGrid },
  { path: 'income', label: 'Income', Icon: ArrowDownLeft },
  { path: 'outcome', label: 'Outcome', Icon: ArrowUpRight },
  { path: 'setting', label: 'Setting', Icon: Gear },
]
const TITLES: Record<string, string> = Object.fromEntries(NAV.map((n) => [n.path, n.label]))

const useHash = () => useSyncExternalStore((l) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l) }, () => location.hash)

function useTheme(): 'light' | 'dark' {
  const { theme } = useSettings()
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const active = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
  useEffect(() => { document.documentElement.dataset.theme = active
    document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = active === 'dark' ? '#2a1f1b' : '#d9d5e6'
  }, [active])
  return active
}

export function App() {
  const theme = useTheme(), settings = useSettings(), { profile } = useData()
  const connection = useConnection(), syncState = useSyncStatus().state
  const syncBad = !!connection && (syncState === 'error' || syncState === 'signin')
  const [dialog, setDialog] = useState<OpenDialog>(null)
  // null = ikuti bulan berjalan, jadi tampilan berpindah sendiri saat bulan berganti.
  const [pickedMonth, setPickedMonth] = useState<string | null>(null)
  const thisMonth = monthKey(useToday())
  const month = pickedMonth ?? thisMonth
  const setMonth = (m: string) => setPickedMonth(m === thisMonth ? null : m)
  const [allTime, setAllTime] = useState(false)
  const [path = '', search = ''] = useHash().replace(/^#\/?/, '').split('?')
  const page = NAV.some((n) => n.path === path) ? path : ''
  const active = NAV.findIndex((n) => n.path === page)
  const close = () => setDialog(null)

  useEffect(() => { document.title = `${TITLES[page]} - Finance Tracker`; scrollTo(0, 0) }, [page])

  const txPage = {
    month: allTime ? null : month,
    setMonth: (m: string | null) => { setAllTime(m === null); if (m) setMonth(m) },
    initialCategory: new URLSearchParams(search).get('kategori') ?? '',
  }
  return (
    <DialogContext value={setDialog}>
      <div className="scene" aria-hidden><i className="day" /><i className="night" /></div>
      <div className={`shell ${settings.sidebarOpen ? 'open' : ''}`}>
        <nav className="sidebar glass" aria-label="Menu utama" style={{ '--i': active } as React.CSSProperties}>
          <div className="brand">
            <img className="logo" src="./icon.svg" alt="" width={46} height={46} /><b>Finance Tracker</b>
            <button type="button" className="icon-btn collapse" onClick={() => setSettings({ sidebarOpen: !settings.sidebarOpen })} aria-label={settings.sidebarOpen ? 'Ciutkan menu' : 'Lebarkan menu'} aria-expanded={settings.sidebarOpen}><PanelLeft size={18} /></button>
          </div>
          <div className="nav-items">
            <span className="nav-pill" aria-hidden />
            {NAV.map(({ path: p, label, Icon }) => (
              <a key={p} href={`#/${p}`} className={p === page ? 'on' : ''} aria-current={p === page ? 'page' : undefined} title={settings.sidebarOpen ? undefined : label}>
                <Icon size={20} strokeWidth={1.8} aria-hidden /><span>{label}</span>
                {p === 'setting' && syncBad && <em className="alert-dot" role="img" aria-label="Sinkron perlu perhatian" title="Sinkron perlu perhatian" />}
              </a>
            ))}
            <button type="button" className="fab" onClick={() => setDialog({ kind: 'tx', type: page === 'income' ? 'income' : 'expense' })} aria-label="Catat transaksi"><Plus size={24} /></button>
          </div>
          <div className="side-foot">
            <button type="button" className="theme-btn" onClick={() => setSettings({ theme: theme === 'dark' ? 'light' : 'dark' })} title={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}>
              {theme === 'dark' ? <Moon size={20} strokeWidth={1.8} aria-hidden /> : <Sun size={20} strokeWidth={1.8} aria-hidden />}<span>{theme === 'dark' ? 'Mode gelap' : 'Mode terang'}</span>
            </button>
            <a href="#/setting" className="me" title="Buka Setting"><Avatar size={36} /><span>{profile.name.trim() || 'Isi namamu'}</span></a>
          </div>
        </nav>
        <main>
          {page === '' && <Dashboard month={month} setMonth={setMonth} />}
          {page === 'income' && <TxPage key={`in${search}`} kind="income" {...txPage} />}
          {page === 'outcome' && <TxPage key={`out${search}`} kind="expense" {...txPage} />}
          {page === 'setting' && <SettingsPage />}
        </main>
      </div>
      {dialog?.kind === 'tx' && <TxDialog key={dialog.tx?.id ?? 'baru'} type={dialog.type} tx={dialog.tx} accountId={dialog.accountId} onClose={close} />}
      {dialog?.kind === 'plan' && <PlanDialog key={dialog.plan.id} plan={dialog.plan} onClose={close} />}
      {dialog?.kind === 'account' && <AccountDialog id={dialog.id} onClose={close} />}
      {dialog?.kind === 'account-form' && <AccountFormDialog id={dialog.id} onClose={close} />}
      <AccountChoice />
      <Toasts />
    </DialogContext>
  )
}
