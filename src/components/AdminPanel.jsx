import { useState } from 'react'
import { CONFIG, formatEur } from '../config'
import { adminAddSupporterLocal, adminResetDemo, adminToggleSim, recordIntent, useLiveStore } from '../live/store'
import { IconSettings } from './Icons'

/** Pannello nascosto per la presentazione: ?admin=1 */
export function AdminPanel() {
  const { mode, modeReason, simPaused } = useLiveStore()
  const [open, setOpen] = useState(true)
  const [uni, setUni] = useState(CONFIG.universities[1].slug)
  const [amount, setAmount] = useState(1)
  const [msg, setMsg] = useState('')

  async function add() {
    try {
      const r = await recordIntent(uni, amount, { bypassRateLimit: true, source: 'admin', utmSource: 'admin' })
      setMsg(r.saved === 'live' ? 'Intento scritto nel database ✓' : 'Intento aggiunto in locale (demo) ✓')
    } catch (e) {
      setMsg(`Errore: ${e?.message || e}`)
    }
  }

  return (
    <aside className={`admin${open ? ' is-open' : ''}`} aria-label="Pannello demo per la presentazione">
      <button type="button" className="admin-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <IconSettings width={18} height={18} /> Pannello demo
      </button>
      {open && (
        <div className="admin-body">
          <p className="admin-mode">Modalità: <strong>{mode.toUpperCase()}</strong><br /><small>{modeReason}</small></p>
          <label htmlFor="adm-uni">Ateneo</label>
          <select id="adm-uni" value={uni} onChange={(e) => setUni(e.target.value)}>
            {CONFIG.universities.map((u) => <option key={u.slug} value={u.slug}>{u.name}</option>)}
          </select>
          <label htmlFor="adm-amt">Importo donato</label>
          <select id="adm-amt" value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
            {CONFIG.donate.amounts.map((a) => <option key={a} value={a}>{formatEur(a)} → {formatEur(a * CONFIG.match.multiplier)}</option>)}
          </select>
          <button type="button" className="btn btn-gold btn-sm" onClick={add}>Aggiungi intento di donazione</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { adminAddSupporterLocal(uni); setMsg('Tifoso aggiunto solo su questo schermo ✓') }}>
            Aggiungi tifoso (solo locale)
          </button>
          {mode === 'demo' && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={adminToggleSim}>
              {simPaused ? 'Riprendi simulazione' : 'Metti in pausa la simulazione'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={mode === 'live'}
            onClick={() => setMsg(adminResetDemo() ? 'Dati demo azzerati ✓' : '')}
          >
            Azzera dati demo
          </button>
          {mode === 'live' && (
            <small>In LIVE si azzera dal SQL Editor di Supabase: <code>truncate public.donation_intents, public.supporters, public.derby_events;</code></small>
          )}
          {msg && <p className="admin-msg" role="status">{msg}</p>}
        </div>
      )}
    </aside>
  )
}
