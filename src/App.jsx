import { useEffect, useState } from 'react'
import { Icon } from './components/ui.jsx'
import { company, fmtTime, toMin, EMPTY_PROFILE } from './lib/data.js'
import { llmAvailable } from './lib/companion.js'
import Employee from './views/Employee.jsx'
import Restaurant from './views/Restaurant.jsx'
import Company from './views/Company.jsx'

const VIEWS = [
  { id: 'dipendente', label: 'Dipendente', icon: 'users' },
  { id: 'ristorante', label: 'Ristorante', icon: 'chef' },
  { id: 'azienda', label: 'Azienda', icon: 'receipt' },
]
const START = toMin('17:42')
const PRESETS = [
  { t: '17:42', label: '17:42', hint: 'ordini aperti' },
  { t: '18:31', label: '18:31', hint: 'ordini chiusi' },
  { t: '20:10', label: '20:10', hint: 'in consegna' },
  { t: '20:31', label: '20:31', hint: 'consegnato' },
]

const viewFromHash = () => {
  const h = window.location.hash.replace('#', '')
  return VIEWS.some((v) => v.id === h) ? h : 'dipendente'
}

export default function App() {
  const [view, setView] = useState(viewFromHash)
  const [clock, setClock] = useState(START) // minuti dalla mezzanotte, ora "demo"
  const [consent, setConsent] = useState(false)
  const [analyticsConsent, setAnalyticsConsent] = useState(false)
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  const [order, setOrder] = useState(null)
  const [budget, setBudget] = useState(company.rules.budgetPerDinner)
  const [llm, setLlm] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  // L'orologio demo avanza in tempo reale (un minuto al minuto)
  useEffect(() => {
    const id = setInterval(() => setClock((c) => Math.min(c + 1, toMin('23:59'))), 60000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    llmAvailable().then(setLlm)
  }, [])

  const go = (id) => {
    window.location.hash = id
    setView(id)
  }
  const reset = () => {
    setClock(START)
    setConsent(false)
    setAnalyticsConsent(false)
    setProfile(EMPTY_PROFILE)
    setOrder(null)
    setBudget(company.rules.budgetPerDinner)
    setResetKey((k) => k + 1)
  }

  const shared = { clock, setClock, consent, setConsent, analyticsConsent, setAnalyticsConsent, profile, setProfile, order, setOrder, budget, setBudget, llm, go }

  return (
    <div className="flex min-h-full flex-col">
      <div className="bg-ink px-4 py-1 text-center text-[13px] font-semibold text-white">
        Concept per un progetto universitario (IULM) · non è un servizio ufficiale né affiliato a Foodracers · dati inventati
      </div>
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-1.5 text-[22px] font-extrabold tracking-[-0.02em]">
            <span className="text-brand">Foodracers</span>
            <span className="font-semibold text-ink">for Business</span>
          </div>
          <nav className="flex gap-1 rounded-2xl bg-paper p-1" aria-label="Viste della demo">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => go(v.id)}
                aria-current={view === v.id ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-[16px] font-bold transition ${view === v.id ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
              >
                <Icon name={v.icon} size={18} />
                {v.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-2xl border border-line px-3 py-1.5" title="Orologio simulato della demo">
              <Icon name="clock" size={18} className="text-brand" />
              <span className="text-[14px] text-muted">Ora demo</span>
              <span className="tnum text-[18px] font-extrabold">{fmtTime(clock)}</span>
              <div className="ml-1 flex gap-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.t}
                    onClick={() => setClock(toMin(p.t))}
                    title={p.hint}
                    className={`tnum min-h-9 rounded-lg px-2 text-[13px] font-bold ${clock === toMin(p.t) ? 'bg-brand text-white' : 'bg-paper text-muted hover:text-ink'}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <span
              className={`hidden rounded-full px-3 py-1 text-[13px] font-bold lg:inline ${llm ? 'bg-leaf-soft text-leaf' : 'bg-paper text-muted'}`}
              title={llm ? 'Testi del companion scritti da un modello linguistico' : 'Risposte del companion generate in locale, senza rete'}
            >
              IA: {llm ? 'modello linguistico' : 'simulata'}
            </span>
            <button onClick={reset} className="flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-muted hover:bg-paper hover:text-ink">
              <Icon name="reset" size={16} /> Ripristina
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1" key={resetKey}>
        {view === 'dipendente' && <Employee {...shared} />}
        {view === 'ristorante' && <Restaurant {...shared} />}
        {view === 'azienda' && <Company {...shared} />}
      </main>
      <footer className="px-6 py-3 text-center text-[13px] text-muted">
        Prototipo dimostrativo per un progetto universitario. Aziende, ristoranti, persone e numeri sono inventati.
      </footer>
    </div>
  )
}
