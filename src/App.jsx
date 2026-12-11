import { useEffect, useRef, useState } from 'react'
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
// Modalità presentazione (attiva di default): la demo non dipende dall'ora vera.
// L'orologio parte da un orario simulato e da lì avanza al ritmo dell'ora reale.
const PRESENTATION_START = toMin('17:45')
const LAST_MINUTE = toMin('23:59')
const JUMPS = [
  { t: '17:30', hint: 'arriva il primo promemoria' },
  { t: '17:45', hint: 'inizio: ordini aperti' },
  { t: '18:15', hint: 'secondo promemoria' },
  { t: '19:30', hint: 'ordini chiusi, in preparazione' },
  { t: '20:10', hint: 'ordine in consegna' },
]
const realMinutes = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}
const presentationAt = (min) => ({ presentation: true, sim: min, at: Date.now() })
const clockOf = (mode) => (mode.presentation ? Math.min(mode.sim + Math.floor((Date.now() - mode.at) / 60000), LAST_MINUTE) : realMinutes())

const viewFromHash = () => {
  const h = window.location.hash.replace('#', '')
  return VIEWS.some((v) => v.id === h) ? h : 'dipendente'
}

export default function App() {
  const [view, setView] = useState(viewFromHash)
  const [timeMode, setTimeMode] = useState(() => presentationAt(PRESENTATION_START))
  const [timeJump, setTimeJump] = useState(0) // conta i salti d'orario fatti dal menu dell'orologio
  const [clock, setClock] = useState(() => clockOf(timeMode)) // minuti dalla mezzanotte
  const [consent, setConsent] = useState(false)
  const [analyticsConsent, setAnalyticsConsent] = useState(false)
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  const [order, setOrder] = useState(null)
  const [budget, setBudget] = useState(company.rules.budgetPerDinner)
  const [llm, setLlm] = useState(false)
  const [reminders, setReminders] = useState(true) // promemoria serale del companion
  const [skipTonight, setSkipTonight] = useState(false) // "stasera non mi fermo"
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  // L'orologio avanza in tempo reale: ricalcolato ogni secondo, cambia solo allo scattare del minuto
  useEffect(() => {
    const tick = () => setClock(clockOf(timeMode))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [timeMode])
  useEffect(() => {
    llmAvailable().then(setLlm)
  }, [])

  const go = (id) => {
    window.location.hash = id
    setView(id)
  }
  const reset = () => {
    setTimeMode(presentationAt(PRESENTATION_START))
    setConsent(false)
    setAnalyticsConsent(false)
    setProfile(EMPTY_PROFILE)
    setOrder(null)
    setBudget(company.rules.budgetPerDinner)
    setReminders(true)
    setSkipTonight(false)
    setResetKey((k) => k + 1)
  }

  const presentation = timeMode.presentation
  const shared = { clock, presentation, timeJump, consent, setConsent, analyticsConsent, setAnalyticsConsent, profile, setProfile, order, setOrder, budget, setBudget, llm, go, reminders, setReminders, skipTonight, setSkipTonight }

  return (
    <div className="flex min-h-full flex-col">
      <div className="bg-ink px-4 py-1 text-center text-[13px] font-semibold text-white">
        Concept per un progetto universitario (IULM) · non è un servizio ufficiale né affiliato a Foodracers · dati inventati
      </div>
      <header className="sticky top-0 z-50 bg-white/95 shadow-[0_2px_16px_rgba(0,0,0,0.05)] backdrop-blur">
        <div className="mx-auto flex max-w-[1720px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6 2xl:gap-x-5">
          <div className="flex items-baseline gap-1.5 text-[22px] font-bold 2xl:text-[24px]">
            <span className="text-brand">Foodracers</span>
            <span className="font-medium text-ink">for Business</span>
          </div>
          <nav className="flex gap-1" aria-label="Viste della demo">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                onClick={() => go(v.id)}
                aria-current={view === v.id ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] font-semibold uppercase transition ${view === v.id ? 'bg-brand text-white' : 'text-ink hover:text-brand'}`}
              >
                <Icon name={v.icon} size={18} className="hidden min-[1440px]:block" />
                {v.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <ClockMenu
              clock={clock}
              presentation={presentation}
              onJump={(min) => {
                setTimeMode(presentationAt(min))
                setTimeJump((n) => n + 1)
              }}
              onRealTime={() => {
                setTimeMode({ presentation: false })
                setTimeJump((n) => n + 1)
              }}
            />
            <span
              className={`hidden rounded-full px-3 py-1 text-[13px] font-medium min-[1800px]:inline ${llm ? 'bg-leaf-soft text-leaf' : 'bg-paper text-muted'}`}
              title={llm ? 'Testi del companion scritti da un modello linguistico' : 'Risposte del companion generate in locale, senza rete'}
            >
              IA: {llm ? 'modello linguistico' : 'simulata'}
            </span>
            <button onClick={reset} aria-label="Ripristina la demo" title="Ripristina la demo" className="flex min-h-10 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold uppercase text-ink hover:text-brand">
              <Icon name="reset" size={18} /> <span className="hidden 2xl:inline">Ripristina</span>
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

/* Orologio della demo: cliccandolo si apre un piccolo menu per saltare a un orario o tornare all'ora reale */
function ClockMenu({ clock, presentation, onJump, onRealTime }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const pick = (fn) => {
    fn()
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        id="clock-button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Orologio della demo: ${fmtTime(clock)}. Cambia orario`}
        title="Cambia l'orario della demo"
        className={`flex min-h-11 items-center gap-2 rounded-full border py-1 pl-3.5 pr-3 transition ${open ? 'border-brand' : 'border-line hover:border-brand'}`}
      >
        <Icon name="clock" size={18} className="text-brand" />
        <span className="tnum text-[18px] font-bold">{fmtTime(clock)}</span>
        <span className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${presentation ? 'bg-paper text-muted' : 'bg-leaf-soft text-leaf'}`}>
          {presentation ? 'demo' : 'ora reale'}
        </span>
      </button>
      {open && (
        <div role="menu" id="clock-menu" aria-label="Orario della demo" className="rise absolute right-0 top-full z-40 mt-2 w-[290px] rounded-2xl border border-line bg-white p-2 shadow-[0_12px_32px_rgba(0,0,0,0.12)]">
          <div className="px-3 pb-1 pt-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted">Modalità presentazione · vai alle</div>
          {JUMPS.map((j) => (
            <button
              key={j.t}
              role="menuitem"
              onClick={() => pick(() => onJump(toMin(j.t)))}
              className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left hover:bg-paper"
            >
              <span className="tnum w-12 shrink-0 text-[15px] font-bold">{j.t}</span>
              <span className="text-[14px] text-muted">{j.hint}</span>
            </button>
          ))}
          <div className="my-1 border-t border-line" />
          <button
            role="menuitem"
            onClick={() => pick(onRealTime)}
            className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left hover:bg-paper ${presentation ? '' : 'text-leaf'}`}
          >
            <span className="flex w-12 shrink-0">
              <Icon name="clock" size={18} />
            </span>
            <span className="text-[14px] font-semibold">Ora reale del computer</span>
          </button>
          <p className="px-3 pb-1 pt-1 text-[12px] leading-snug text-muted">
            In modalità presentazione si può ordinare a qualsiasi ora. Con l&rsquo;ora reale valgono le regole vere: ordini entro le 18:30.
          </p>
        </div>
      )}
    </div>
  )
}
