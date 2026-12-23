import { CalendarClock, Check } from 'lucide-react'
import { useState } from 'react'
import { formatDate, formatDay } from '../lib/dates'
import { formatRp } from '../lib/money'
import { missing, pendingPlans, planToTx } from '../lib/plan'
import type { Data, Kind, Plan } from '../lib/types'
import { realizePlans, restorePlans, useData } from '../store'
import { useDialog } from './dialogs'
import { CategoryIcon } from './icons'
import { attempt, ConfirmDialog, Dot, Money, toast, useToday } from './kit'
import { TYPE_LABEL } from './TxForm'

/** Simpan rencana yang sudah lengkap sebagai transaksi. Mengembalikan jumlah yang tersimpan. */
function commit(plans: Plan[], data: Data, today: string): number {
  const now = Date.now()
  const made = plans.flatMap((p, i) => planToTx(p, data, today, now + i) ?? [])
  if (!made.length || !attempt(() => realizePlans(made))) return 0
  const ids = new Set(made.map((t) => t.id)), done = plans.filter((p) => ids.has(p.id))
  toast(done.length === 1 ? `${TYPE_LABEL[done[0].type]} ${formatRp(done[0].amount)} tersimpan` : `${done.length} rencana tersimpan`, {
    action: { label: 'Urungkan', run: () => attempt(() => restorePlans(done)) },
  })
  return made.length
}

/** Rencana yang menunggu di halaman Income atau Outcome. Selalu tampil semua, tidak ikut filter bulan. */
export function PlanPanel({ kind }: { kind: Kind }) {
  const data = useData(), open = useDialog(), today = useToday()
  const [asking, setAsking] = useState(false)
  const plans = pendingPlans(data, kind)
  if (!plans.length) return null
  const label = TYPE_LABEL[kind].toLowerCase()
  const sum = (list: Plan[]) => list.reduce((s, p) => s + p.amount, 0)
  const ready = plans.filter((p) => !missing(p, data)), later = ready.filter((p) => p.date > today)
  const cats = new Map(data.categories.map((c) => [c.id, c])), accs = new Map(data.accounts.map((a) => [a.id, a]))

  return (
    <section className="panel glass plans">
      <header className="panel-head">
        <div>
          <h2>Rencana {label} <Money value={sum(plans)} /></h2>
          <p className="hint">Belum dihitung ke saldo. Tekan Simpan kalau sudah terjadi.</p>
        </div>
        {ready.length > 1 && <button type="button" className="btn soft" onClick={() => setAsking(true)}><Check size={16} aria-hidden />Simpan semua</button>}
      </header>
      <ul>
        {plans.map((p) => {
          const cat = cats.get(p.categoryId ?? ''), acc = accs.get(p.accountId ?? ''), lack = missing(p, data)
          const day = formatDay(p.date), when = p.date < today ? `${formatDate(p.date)}, sudah lewat` : p.date === today ? day : formatDate(p.date)
          const title = p.note || cat?.name || `Rencana ${label}`
          const edit = () => open({ kind: 'plan', plan: p })
          return (
            <li key={p.id}>
              <button type="button" className="tx" onClick={edit}>
                <span className="tx-icon plan">{cat ? <CategoryIcon icon={cat.icon} /> : <CalendarClock size={18} strokeWidth={1.8} aria-hidden />}</span>
                <span className="tx-main">
                  <b>{title}</b>
                  <small>
                    <span>{when}</span>
                    {acc && !lack && <span><Dot color={acc.color} />{acc.name}</span>}
                    {lack && <span>Belum ada {lack}</span>}
                  </small>
                </span>
                <span className="tx-amount"><Money value={p.amount} /></span>
              </button>
              <button type="button" className="btn soft" aria-label={`${lack ? 'Lengkapi' : 'Simpan'} ${title}`} onClick={() => { if (lack) edit(); else commit([p], data, today) }}>{lack ? 'Lengkapi' : 'Simpan'}</button>
            </li>
          )
        })}
      </ul>
      {asking && (
        <ConfirmDialog title={`Simpan ${ready.length} rencana ${label}?`} confirm="Simpan semua" tone="solid" onClose={() => setAsking(false)} onConfirm={() => commit(ready, data, today)}>
          <p>Totalnya <b><Money value={sum(ready)} /></b> dan akan langsung dihitung ke saldo.</p>
          {later.length > 0 && <p>{later.length} rencana yang tanggalnya belum tiba akan dicatat dengan tanggal hari ini.</p>}
          {plans.length > ready.length && <p>{plans.length - ready.length} rencana belum lengkap, jadi tetap menunggu.</p>}
        </ConfirmDialog>
      )}
    </section>
  )
}
