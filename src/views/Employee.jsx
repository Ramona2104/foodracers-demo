import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerBlob, Icon, RoundBlob, Tag } from '../components/ui.jsx'
import { DishPhoto, RestaurantLogo } from '../components/art.jsx'
import {
  ALLERGENS, DIETS, FILTER_TAGS, INTOLERANCES, TASTES, SAMPLE_PROFILE, TONIGHT,
  company, fmtEur, fmtTime, restaurantById, toMin, tonightDishes, tonightRestaurants,
} from '../lib/data.js'
import { SUGGESTIONS, blockedAllergens, checkDish, llmText, recommend } from '../lib/companion.js'

const DEADLINE = toMin(company.rules.orderDeadline)
const DELIVERY = toMin(company.rules.deliveryTime)
const PICKUP = toMin('20:05')
const [REMIND, LAST_CALL] = company.rules.reminders.map(toMin)

// Promemoria serale del companion: quale è attivo adesso (null, 'first' o 'last').
// Solo se attivi in My Diet, prima della chiusura ordini e se Giulia non ha ancora ordinato.
function activeReminder({ clock, order, reminders, skipTonight }) {
  if (!reminders || skipTonight || order || clock < REMIND || clock >= DEADLINE) return null
  return clock >= LAST_CALL ? 'last' : 'first'
}

function reminderMsg(kind, clock, budget) {
  if (kind === 'last')
    return {
      from: 'bot',
      kind: 'reminder',
      time: company.rules.reminders[1],
      text: `Mancano ${DEADLINE - clock} minuti alla chiusura degli ordini delle ${company.rules.orderDeadline} e non hai ancora ordinato. Se stasera ti fermi, dimmi cosa ti va e ti preparo la scelta in un attimo.`,
    }
  return {
    from: 'bot',
    kind: 'reminder',
    time: company.rules.reminders[0],
    text: `Ciao Giulia! Stasera ti fermi in ufficio? Ricordati di prenotare la cena entro le ${company.rules.orderDeadline}: arriva in reception alle ${company.rules.deliveryTime} e Alfa Advisory la paga fino a ${fmtEur(budget)}. Cosa ti va di mangiare?`,
  }
}

function orderStage(clock) {
  if (clock < DEADLINE) return 0 // ricevuto
  if (clock < PICKUP) return 1 // in preparazione
  if (clock < DELIVERY) return 2 // in consegna
  return 3 // consegnato
}

const STEPS = [
  { id: 'diet', n: 1, title: 'Profilo My Diet', text: 'Consenso esplicito ai dati sanitari, poi allergie, dieta e ingredienti da evitare.' },
  { id: 'home', n: 2, title: 'Companion IA', text: 'Alle 17:30 scrive lui: chiede cosa ti va e ricorda di ordinare. Consiglia solo piatti sicuri per il profilo e nel budget.' },
  { id: 'order', n: 3, title: 'Ordine per le 20:30', text: 'Modifiche solo tra quelle ammesse dal ristorante. Lo stato segue l’orologio demo.' },
]

export default function Employee(props) {
  const { consent, order } = props
  const [screen, setScreen] = useState('home')
  const [sheet, setSheet] = useState(null) // { dish, mods }
  const [cart, setCart] = useState([])
  const [dismissed, setDismissed] = useState([]) // notifiche già aperte o chiuse (per ogni salto d'orario)

  const current = screen
  const reminder = activeReminder(props)
  const bannerKey = `${props.timeJump}:${reminder}` // dopo un salto d'orario la notifica può ricomparire
  const openReminder = () => {
    setDismissed((d) => [...d, bannerKey])
    setSheet(null)
    setScreen('home')
    setTimeout(() => {
      const sc = document.getElementById('phone-scroll')
      const el = document.getElementById('companion')
      if (sc && el) sc.scrollTo({ top: sc.scrollTop + el.getBoundingClientRect().top - sc.getBoundingClientRect().top - 8, behavior: 'smooth' })
    }, 60)
  }

  return (
    <div className="relative overflow-x-clip">
    <CornerBlob className="pointer-events-none absolute left-0 top-0 hidden w-[230px] 2xl:block" />
    <div className="relative mx-auto grid max-w-[1180px] items-start gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12">
      <aside className="order-2 lg:order-1 lg:pt-10">
        <h1 className="text-[clamp(34px,3.6vw,48px)] font-bold leading-[1.08] [text-wrap:balance]">
          La cena in ufficio, sicura e <span className="text-brand">pagata dall&rsquo;azienda</span>
        </h1>
        <p className="mt-3 max-w-[560px] text-[18px] text-muted">
          Giulia lavora fino a tardi da Alfa Advisory. Ordina entro le 18:30 dai ristoranti di turno stasera e riceve la cena in reception alle 20:30.
        </p>
        <ol className="mt-6 grid gap-3">
          {STEPS.map((s) => {
            const active = current === s.id
            const done = (s.id === 'diet' && consent) || (s.id === 'order' && order)
            return (
              <li key={s.id}>
                <button
                  onClick={() => setScreen(s.id)}
                  className={`flex w-full items-start gap-4 rounded-[24px] border-2 bg-white p-4 text-left transition ${active ? 'border-brand shadow-[0_8px_30px_rgba(235,64,37,0.14)]' : 'border-line hover:border-brand/40'}`}
                >
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full text-[17px] font-bold ${done ? 'bg-leaf text-white' : active ? 'bg-brand text-white' : 'bg-paper text-muted'}`}>
                    {done ? <Icon name="check" size={20} stroke={3} /> : s.n}
                  </span>
                  <span>
                    <span className="block text-[18px] font-bold">{s.title}</span>
                    <span className="block text-[16px] text-muted">{s.text}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            ['30 €', 'budget a cena pagato dall’azienda'],
            ['1', 'consegna unica in sede'],
            ['1', 'fattura al mese'],
          ].map(([v, l]) => (
            <div key={l} className="rounded-[24px] bg-paper p-3">
              <div className="text-[26px] font-bold text-brand">{v}</div>
              <div className="text-[14px] leading-snug text-muted">{l}</div>
            </div>
          ))}
        </div>
      </aside>

      <div className="relative order-1 flex justify-center lg:order-2">
        <RoundBlob className="pointer-events-none absolute left-1/2 top-1/2 hidden w-[660px] max-w-none -translate-x-[46%] -translate-y-1/2 sm:block" />
        <Phone clock={props.clock}>
          <div className="relative flex h-full flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar" id="phone-scroll">
              {screen === 'home' && <Home {...props} cart={cart} setCart={setCart} openDish={setSheet} setScreen={setScreen} />}
              {screen === 'diet' && <Diet {...props} setScreen={setScreen} />}
              {screen === 'order' && <OrderScreen {...props} cart={cart} setCart={setCart} setScreen={setScreen} />}
            </div>
            {screen === 'home' && cart.length > 0 && !order && (
              <CartBar cart={cart} budget={props.budget} onOpen={() => setScreen('order')} />
            )}
            <TabBar screen={screen} setScreen={setScreen} badge={order ? '1' : cart.length ? String(cart.length) : null} />
            {sheet && (
              <DishSheet
                {...props}
                sheet={sheet}
                cart={cart}
                onClose={() => setSheet(null)}
                onAdd={(item) => {
                  setCart((c) => [...c, item])
                  setSheet(null)
                }}
              />
            )}
            {reminder && !dismissed.includes(bannerKey) && (
              <ReminderBanner kind={reminder} clock={props.clock} onOpen={openReminder} onClose={() => setDismissed((d) => [...d, bannerKey])} />
            )}
          </div>
        </Phone>
      </div>
    </div>
    </div>
  )
}

function Phone({ clock, children }) {
  return (
    <div className="relative w-[392px] max-w-full rounded-[54px] bg-ink p-[11px] shadow-[0_34px_60px_-24px_rgba(0,0,0,.45)]">
      <div className="relative h-[min(800px,calc(100vh-170px))] min-h-[640px] overflow-hidden rounded-[44px] bg-white">
        <div className="flex h-11 items-center justify-between px-7 text-[14px] font-bold">
          <span className="tnum">{fmtTime(clock)}</span>
          <span className="h-6 w-24 rounded-full bg-ink" />
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-4 rounded-[3px] border-2 border-ink" />
          </span>
        </div>
        <div className="h-[calc(100%-44px)]">{children}</div>
      </div>
    </div>
  )
}

function ReminderBanner({ kind, clock, onOpen, onClose }) {
  const { reminders, orderDeadline } = company.rules
  const text =
    kind === 'last'
      ? `Mancano ${DEADLINE - clock} minuti: ordina la cena entro le ${orderDeadline}, oppure dimmi che stasera non ti fermi.`
      : `Ciao Giulia, stasera ti fermi in ufficio? Dimmi cosa ti va e prenota la cena entro le ${orderDeadline}.`
  return (
    <div className="rise absolute inset-x-2.5 top-1 z-30" role="status" id="reminder-banner">
      <div className="flex items-start gap-1 rounded-[22px] bg-white/95 p-3 shadow-[0_14px_36px_rgba(0,0,0,0.2)] ring-1 ring-black/5 backdrop-blur">
        <button onClick={onOpen} className="flex min-w-0 flex-1 items-start gap-2.5 text-left">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
            <Icon name="bell" size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2 text-[13px] font-semibold text-muted">
              <span>Companion</span>
              <span className="tnum">{kind === 'last' ? reminders[1] : reminders[0]}</span>
            </span>
            <span className="mt-0.5 block text-[15px] font-semibold leading-snug text-ink">{text}</span>
          </span>
        </button>
        <button onClick={onClose} aria-label="Chiudi la notifica" className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-muted hover:text-ink">
          <Icon name="x" size={16} />
        </button>
      </div>
    </div>
  )
}

function TabBar({ screen, setScreen, badge }) {
  const tabs = [
    { id: 'home', label: 'Stasera', icon: 'home' },
    { id: 'diet', label: 'My Diet', icon: 'leaf' },
    { id: 'order', label: 'Ordine', icon: 'bag' },
  ]
  return (
    <nav className="grid grid-cols-3 border-t border-line bg-white pb-3 pt-1.5">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => setScreen(t.id)} className={`relative flex min-h-12 flex-col items-center justify-center text-[12px] font-medium ${screen === t.id ? 'text-brand' : 'text-muted'}`}>
          <Icon name={t.icon} size={22} />
          {t.label}
          {t.id === 'order' && badge && (
            <span className="absolute right-[34%] top-0.5 grid size-5 place-items-center rounded-full bg-brand text-[11px] text-white">{badge}</span>
          )}
        </button>
      ))}
    </nav>
  )
}

/* ---------- Schermata "Stasera" ---------- */

function Home(props) {
  const { clock, presentation, budget, order, consent, profile, openDish, setScreen } = props
  const [filters, setFilters] = useState([])
  const left = DEADLINE - clock
  const pastDeadline = left <= 0
  // In modalità presentazione l'orario non blocca mai l'ordine
  const closed = pastDeadline && !presentation

  const toggle = (t) => setFilters((f) => (f.includes(t) ? f.filter((x) => x !== t) : [...f, t]))

  return (
    <div>
      <div className="relative overflow-hidden px-5 pb-4 pt-2">
        <CornerBlob className="pointer-events-none absolute -right-2 -top-1 w-[130px] -scale-x-100" />
        <div className="relative text-[15px] font-medium text-muted first-letter:uppercase">{TONIGHT.label}</div>
        <div className="relative text-[30px] font-bold leading-tight">
          Ciao <span className="text-brand">Giulia</span>
        </div>
        <div className="relative mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-[20px] bg-brand p-3 text-white">
            <div className="text-[12px] font-medium opacity-90">Budget stasera</div>
            <div className="tnum text-[22px] font-bold">{fmtEur(budget)}</div>
          </div>
          <div className="rounded-[20px] bg-paper p-3">
            <div className="text-[12px] font-medium text-muted">Ordina entro le 18:30</div>
            <div className="tnum text-[22px] font-bold">
              {pastDeadline ? 'Chiuso' : left >= 60 ? `${Math.floor(left / 60)} h ${left % 60} min` : `${left} min`}
            </div>
            {pastDeadline && presentation && !order && <div className="text-[11px] font-medium leading-tight text-muted">Demo: puoi ordinare lo stesso</div>}
          </div>
        </div>
        <div className="relative mt-2 flex items-center gap-2 rounded-full border border-line px-3 py-2 text-[14px] font-medium text-ink">
          <Icon name="truck" size={18} className="text-brand" />
          Consegna in sede alle 20:30 · {company.deliveryPoint}
        </div>
      </div>

      {order && (
        <button onClick={() => setScreen('order')} className="mx-4 mt-4 flex w-[calc(100%-32px)] items-center gap-3 rounded-2xl bg-leaf-soft p-3 text-left">
          <Icon name="check" size={22} className="text-leaf" stroke={3} />
          <span className="text-[15px] font-semibold text-leaf">Hai già ordinato per stasera. Vedi lo stato</span>
        </button>
      )}

      <Companion {...props} closed={closed} />

      <div className="px-4 pb-6 pt-2">
        <h2 className="text-[20px] font-bold">Di turno stasera</h2>
        <p className="text-[14px] text-muted">{tonightRestaurants.length} ristoranti indipendenti, consegna unica alle 20:30</p>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
          {FILTER_TAGS.map((t) => (
            <button
              key={t}
              onClick={() => toggle(t)}
              aria-pressed={filters.includes(t)}
              className={`min-h-9 shrink-0 rounded-full border px-3 text-[14px] font-semibold ${filters.includes(t) ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink'}`}
            >
              {t}
            </button>
          ))}
        </div>
        {tonightRestaurants.map((r) => {
          const list = tonightDishes.filter((d) => d.restaurantId === r.id && filters.every((f) => d.tags.includes(f)))
          return (
            <div key={r.id} className="mt-5">
              <div className="flex items-center gap-2.5">
                <RestaurantLogo id={r.id} size={38} />
                <div className="min-w-0 leading-tight">
                  <h3 className="text-[17px] font-bold">{r.name}</h3>
                  <div className="text-[13px] text-muted">{r.cuisine}</div>
                </div>
              </div>
              {list.length === 0 && <p className="mt-2 text-[14px] text-muted">Nessun piatto con questi filtri.</p>}
              <div className="mt-2 grid gap-2">
                {list.map((d) => {
                  const c = checkDish(d, profile, consent)
                  return (
                    <button
                      key={d.id}
                      onClick={() => openDish({ dish: d, mods: c.autoMods || [] })}
                      className={`flex items-start gap-3 rounded-[20px] border border-line p-2.5 text-left shadow-[0_4px_18px_rgba(0,0,0,0.05)] transition hover:border-brand ${c.ok ? 'bg-white' : 'bg-paper'}`}
                    >
                      <DishPhoto dish={d} size={66} rounded={16} className={c.ok ? '' : 'opacity-45 grayscale'} />
                      <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <span className={`min-w-0 text-[16px] font-bold leading-snug ${c.ok ? '' : 'text-muted'}`}>{d.name}</span>
                        <span className="tnum shrink-0 whitespace-nowrap text-[16px] font-bold">{fmtEur(d.price)}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="mr-1 whitespace-nowrap text-[13px] text-muted">~{d.kcal} kcal</span>
                        {d.tags.filter((t) => t !== 'bilanciato').slice(0, 3).map((t) => (
                          <Tag key={t} small>{t}</Tag>
                        ))}
                      </div>
                      {!c.ok && (
                        <div className="mt-1.5 flex items-center gap-1 text-[13px] font-bold text-danger">
                          <Icon name="shield" size={15} /> {c.reason}: non adatto al tuo profilo
                        </div>
                      )}
                      {c.ok && c.autoMods?.length > 0 && (
                        <div className="mt-1.5 text-[13px] font-semibold text-leaf">Con «{c.autoMods.join(', ')}» per il tuo profilo</div>
                      )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Companion({ profile, consent, budget, llm, openDish, closed, order, setScreen, clock, reminders, skipTonight, setSkipTonight }) {
  const firstReminder = activeReminder({ clock, order, reminders, skipTonight })
  const [msgs, setMsgs] = useState(() => [
    firstReminder
      ? reminderMsg(firstReminder, clock, budget)
      : { from: 'bot', text: 'Ciao Giulia! Dimmi cosa ti va stasera: scelgo solo tra i piatti dei ristoranti di turno, rispettando il tuo profilo e il budget.' },
  ])
  const lastCallSent = useRef(firstReminder === 'last')
  // Alle 18:15, se Giulia non ha ancora ordinato, il companion le riscrive
  useEffect(() => {
    if (lastCallSent.current || activeReminder({ clock, order, reminders, skipTonight }) !== 'last') return
    lastCallSent.current = true
    setMsgs((m) => [...m, reminderMsg('last', clock, budget)])
  }, [clock, order, reminders, skipTonight, budget])

  const decline = () => {
    setSkipTonight(true)
    setMsgs((m) => [
      ...m,
      { from: 'me', text: 'Stasera non mi fermo' },
      { from: 'bot', text: `Va bene, niente cena in ufficio stasera: non ti scrivo più fino a domani alle ${company.rules.reminders[0]}. Se cambi idea puoi ordinare qui fino alle ${company.rules.orderDeadline}.` },
    ])
  }
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const turn = useRef(0)
  const endRef = useRef(null)

  useEffect(() => {
    if (msgs.length > 1) endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [msgs, busy])

  const ask = async (text) => {
    if (!text.trim() || busy) return
    setInput('')
    setMsgs((m) => [...m, { from: 'me', text }])
    setBusy(true)
    const ctx = { dishes: tonightDishes, profile, consent, budget, turn: turn.current++ }
    const result = recommend(text, ctx)
    let reply = result.text
    const started = Date.now()
    if (llm && result.picks.length) {
      const t = await llmText(text, result, ctx)
      if (t) reply = t + (consent ? '' : ' Attiva My Diet per consigli che tengano conto di allergie e intolleranze.')
    }
    await new Promise((r) => setTimeout(r, Math.max(0, 650 - (Date.now() - started))))
    setMsgs((m) => [...m, { from: 'bot', text: reply, picks: result.picks }])
    setBusy(false)
  }

  return (
    <div className="px-4 pt-4" id="companion">
      <div className="rounded-3xl border border-line bg-paper p-3">
        <div className="flex items-center gap-2 px-1 pb-2">
          <span className="grid size-9 place-items-center rounded-full bg-brand text-white">
            <Icon name="spark" size={18} />
          </span>
          <div className="leading-tight">
            <div className="text-[16px] font-bold">Companion</div>
            <div className="text-[12px] font-semibold text-muted">{consent ? 'Usa il tuo profilo My Diet' : 'My Diet non attivo'}</div>
          </div>
        </div>
        <div className="grid gap-2">
          {msgs.map((m, i) => (
            <div key={i} className={`rise ${m.from === 'me' ? 'justify-self-end' : ''}`}>
              {m.kind === 'reminder' && (
                <div className="mb-1 flex items-center gap-1 px-1 text-[12px] font-semibold text-brand">
                  <Icon name="bell" size={14} /> Promemoria delle {m.time}
                </div>
              )}
              <div className={`max-w-[290px] rounded-2xl px-3 py-2 text-[15px] leading-snug ${m.from === 'me' ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-white'}`}>
                {m.text}
              </div>
              {m.picks?.length > 0 && (
                <div className="mt-2 grid gap-2">
                  {m.picks.map((p) => (
                    <PickCard key={p.dish.id} pick={p} budget={budget} disabled={closed || !!order} onOrder={() => openDish({ dish: p.dish, mods: p.mods })} />
                  ))}
                </div>
              )}
              {m.kind === 'reminder' && i === msgs.length - 1 && !busy && !order && !closed && (
                <div className="mt-2 flex flex-wrap gap-1.5" id="reminder-replies">
                  <button onClick={() => ask('Sì, mi fermo: scegli tu')} className="min-h-10 rounded-full bg-brand px-3.5 text-[14px] font-semibold text-white hover:bg-brand-dark">
                    Sì, mi fermo: scegli tu
                  </button>
                  <button onClick={decline} className="min-h-10 rounded-full border border-line bg-white px-3.5 text-[14px] font-semibold text-ink hover:border-brand">
                    Stasera non mi fermo
                  </button>
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="w-16 rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[20px] leading-none">
              <span className="dot">•</span>
              <span className="dot [animation-delay:.2s]">•</span>
              <span className="dot [animation-delay:.4s]">•</span>
            </div>
          )}
          <div ref={endRef} />
        </div>
        {!consent && (
          <button onClick={() => setScreen('diet')} className="mt-2 flex w-full items-center gap-2 rounded-2xl bg-warn-soft px-3 py-2 text-left text-[13px] font-semibold text-warn">
            <Icon name="shield" size={16} /> Attiva My Diet per escludere i tuoi allergeni
          </button>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => ask(s)} disabled={busy} className="min-h-9 rounded-full border border-brand bg-white px-3 text-left text-[14px] font-medium text-brand hover:bg-brand hover:text-white">
              {s}
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            ask(input)
          }}
        >
          <input
            id="companion-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Scrivi cosa ti va…"
            className="min-h-11 flex-1 rounded-full border border-line bg-white px-4 text-[16px] outline-none focus:border-brand"
          />
          <button type="submit" aria-label="Invia" className="grid size-11 place-items-center rounded-full bg-brand text-white">
            <Icon name="send" size={18} />
          </button>
        </form>
        <p className="mt-2 px-1 text-[12px] leading-snug text-muted">
          I consigli si basano sugli ingredienti dichiarati dai ristoranti. In caso di allergie gravi verifica sempre con il ristorante.
        </p>
      </div>
    </div>
  )
}

function PickCard({ pick, budget, onOrder, disabled }) {
  const { dish, mods } = pick
  const r = restaurantById[dish.restaurantId]
  return (
    <div className="rounded-[20px] border border-line bg-white p-3 shadow-[0_4px_18px_rgba(0,0,0,0.05)]">
      <div className="flex items-start gap-3">
        <DishPhoto dish={dish} size={76} rounded={18} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-[16px] font-bold leading-snug">{dish.name}</div>
            <div className="tnum shrink-0 whitespace-nowrap text-[16px] font-bold">{fmtEur(dish.price)}</div>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-muted">
            <RestaurantLogo id={r.id} size={20} />
            {r.name}
          </div>
        </div>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1">
        <span className="mr-1 whitespace-nowrap text-[13px] text-muted">~{dish.kcal} kcal</span>
        {dish.tags.map((t) => (
          <Tag key={t} small>{t}</Tag>
        ))}
      </div>
      {mods.length > 0 && <div className="mt-1.5 text-[13px] font-semibold text-leaf">Modifica: {mods.join(', ')}</div>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[13px] leading-tight text-muted">
          Budget residuo
          <b className="tnum block text-[15px] text-ink">{fmtEur(budget - dish.price)}</b>
        </span>
        <button onClick={onOrder} disabled={disabled} className="min-h-10 whitespace-nowrap rounded-full bg-brand px-3.5 text-[14px] font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted">
          Ordina per le 20:30
        </button>
      </div>
    </div>
  )
}

function CartBar({ cart, budget, onOpen }) {
  const total = cart.reduce((s, i) => s + i.dish.price, 0)
  return (
    <div className="border-t border-line bg-white px-4 py-2">
      <button onClick={onOpen} className="flex min-h-12 w-full items-center justify-between rounded-full bg-brand px-5 text-white">
        <span className="text-[15px] font-bold">{cart.length === 1 ? '1 piatto' : `${cart.length} piatti`} · vai all&rsquo;ordine</span>
        <span className="tnum text-[16px] font-bold">{fmtEur(total)} / {fmtEur(budget)}</span>
      </button>
    </div>
  )
}

/* ---------- Scheda piatto con modifiche consentite ---------- */

function DishSheet({ sheet, profile, consent, budget, cart, order, clock, presentation, onClose, onAdd }) {
  const { dish } = sheet
  const [mods, setMods] = useState(sheet.mods)
  const r = restaurantById[dish.restaurantId]
  const check = checkDish(dish, profile, consent)
  const spent = cart.reduce((s, i) => s + i.dish.price, 0)
  const over = spent + dish.price > budget
  const closed = !presentation && clock >= DEADLINE
  const blocked = blockedAllergens(profile, consent)

  let reason = null
  if (!check.ok) reason = `${check.reason}: non adatto al tuo profilo`
  else if (order) reason = 'Hai già un ordine per stasera'
  else if (closed) reason = 'Ordini chiusi alle 18:30'
  else if (over) reason = `Supera il budget: restano ${fmtEur(budget - spent)}`

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-ink/40" onClick={onClose}>
      <div className="rise max-h-[88%] overflow-y-auto rounded-t-[28px] bg-white p-5 no-scrollbar" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={dish.name}>
        <div className="flex items-start gap-3">
          <DishPhoto dish={dish} size={92} rounded={20} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[13px] font-bold text-brand">
              <RestaurantLogo id={r.id} size={20} />
              {r.name}
            </div>
            <h3 className="mt-0.5 text-[22px] font-bold leading-tight">{dish.name}</h3>
          </div>
          <button onClick={onClose} aria-label="Chiudi" className="grid size-10 shrink-0 place-items-center rounded-full bg-paper">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="tnum text-[18px] font-bold">{fmtEur(dish.price)}</span>
          <span className="mx-1 text-[14px] text-muted">~{dish.kcal} kcal indicative</span>
          {dish.tags.map((t) => (
            <Tag key={t} small>{t}</Tag>
          ))}
        </div>
        <div className="mt-4 text-[14px] font-bold text-muted">Ingredienti dichiarati</div>
        <p className="text-[15px]">{dish.ingredients.join(', ')}</p>
        <div className="mt-3 text-[14px] font-bold text-muted">Allergeni (Reg. UE 1169/2011)</div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {dish.allergens.length === 0 && <span className="text-[15px]">Nessuno dei 14 allergeni dichiarato</span>}
          {dish.allergens.map((a) => (
            <span key={a} className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${blocked.includes(a) ? 'bg-danger-soft text-danger' : 'bg-paper text-ink'}`}>
              {a}
            </span>
          ))}
        </div>
        <div className="mt-4 text-[14px] font-bold text-muted">Modifiche possibili</div>
        <p className="text-[13px] text-muted">Puoi scegliere solo quelle che {r.name} ha indicato come fattibili.</p>
        <div className="mt-2 grid gap-1.5">
          {dish.modifications.map((m) => (
            <label key={m} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 text-[15px] font-semibold">
              <input
                type="checkbox"
                className="size-5 accent-[var(--color-brand)]"
                checked={mods.includes(m)}
                onChange={() => setMods((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]))}
              />
              {m}
              {sheet.mods.includes(m) && <span className="ml-auto text-[12px] font-bold text-leaf">dal tuo profilo</span>}
            </label>
          ))}
        </div>
        {reason && <div className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-[14px] font-semibold text-danger">{reason}</div>}
        <button
          disabled={!!reason}
          onClick={() => onAdd({ dish, mods })}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[16px] font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted"
        >
          Aggiungi all&rsquo;ordine · {fmtEur(dish.price)}
        </button>
      </div>
    </div>
  )
}

/* ---------- Ordine e stato ---------- */

function OrderScreen({ cart, setCart, order, setOrder, budget, clock, presentation, setScreen }) {
  const total = cart.reduce((s, i) => s + i.dish.price, 0)
  const closed = !presentation && clock >= DEADLINE

  if (order) return <Confirmation order={order} setOrder={setOrder} clock={clock} budget={budget} setCart={setCart} />

  return (
    <div className="px-5 pb-6 pt-2">
      <h2 className="text-[24px] font-bold">Il tuo ordine</h2>
      <p className="text-[14px] text-muted">Consegna unica in sede alle 20:30 · {company.deliveryPoint}</p>
      {cart.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-paper p-6 text-center">
          <Icon name="bag" size={36} className="mx-auto text-muted" />
          <p className="mt-2 text-[16px] font-semibold">Non hai ancora scelto la cena</p>
          <button onClick={() => setScreen('home')} className="mt-3 min-h-11 rounded-full bg-brand px-5 text-[15px] font-medium text-white">
            Chiedi al companion
          </button>
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-2">
            {cart.map((it, i) => (
              <div key={i} className="flex items-start gap-3 rounded-2xl border border-line p-3">
                <DishPhoto dish={it.dish} size={54} rounded={14} />
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-bold leading-snug">{it.dish.name}</div>
                  <div className="text-[13px] text-muted">{restaurantById[it.dish.restaurantId].name}</div>
                  {it.mods.length > 0 && <div className="text-[13px] font-semibold text-leaf">{it.mods.join(', ')}</div>}
                </div>
                <div className="text-right">
                  <div className="tnum whitespace-nowrap font-bold">{fmtEur(it.dish.price)}</div>
                  <button onClick={() => setCart((c) => c.filter((_, j) => j !== i))} className="text-[13px] font-semibold text-muted underline">
                    Rimuovi
                  </button>
                </div>
              </div>
            ))}
          </div>
          <Totals total={total} budget={budget} />
          <button
            disabled={closed}
            onClick={() => {
              setOrder({ items: cart, total, placedAt: clock, code: 'FR-' + (4810 + cart.length) })
              setCart([])
            }}
            className="mt-4 min-h-13 w-full rounded-full bg-brand py-3 text-[17px] font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted"
          >
            {closed ? 'Ordini chiusi alle 18:30' : 'Ordina per le 20:30'}
          </button>
          <p className="mt-2 text-center text-[13px] text-muted">Nessun pagamento: l&rsquo;importo va sulla fattura mensile di Alfa Advisory.</p>
        </>
      )}
    </div>
  )
}

function Totals({ total, budget }) {
  return (
    <div className="mt-4 rounded-2xl bg-paper p-3 text-[15px]">
      <div className="flex justify-between">
        <span>Totale</span>
        <b className="tnum">{fmtEur(total)}</b>
      </div>
      <div className="flex justify-between text-muted">
        <span>Pagato dall&rsquo;azienda</span>
        <span className="tnum">{fmtEur(Math.min(total, budget))}</span>
      </div>
      <div className="flex justify-between text-muted">
        <span>Budget residuo</span>
        <span className="tnum">{fmtEur(Math.max(0, budget - total))}</span>
      </div>
    </div>
  )
}

function Confirmation({ order, setOrder, clock, budget, setCart }) {
  const stage = orderStage(clock)
  const steps = useMemo(
    () => [
      { t: 'Ordine ricevuto', s: `Alle ${fmtTime(order.placedAt)} · modificabile fino alle 18:30` },
      { t: 'In preparazione', s: 'Ordini chiusi alle 18:30, il ristorante cucina' },
      { t: 'In consegna', s: 'Il Racer ha ritirato alle 20:05' },
      { t: 'Consegnato in reception', s: `${company.deliveryPoint}, alle 20:30` },
    ],
    [order.placedAt],
  )
  return (
    <div className="px-5 pb-6 pt-2">
      <div className="rise rounded-3xl bg-leaf p-5 text-white">
        <Icon name="check" size={34} stroke={3} />
        <div className="mt-1 text-[24px] font-bold leading-tight">{stage === 3 ? 'Buona cena, Giulia!' : 'Ordine confermato'}</div>
        <div className="text-[15px] opacity-90">
          Codice {order.code} · consegna alle 20:30 in reception
        </div>
      </div>
      <ol className="mt-5 grid gap-0">
        {steps.map((s, i) => {
          const done = i < stage
          const now = i === stage
          return (
            <li key={s.t} className="relative flex gap-3 pb-4">
              {i < steps.length - 1 && <span className={`absolute left-[13px] top-7 h-[calc(100%-20px)] w-0.5 ${i < stage ? 'bg-leaf' : 'bg-line'}`} />}
              <span className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full ${done ? 'bg-leaf text-white' : now ? 'bg-brand text-white ring-4 ring-brand-soft' : 'bg-paper text-muted'}`}>
                {done ? <Icon name="check" size={15} stroke={3} /> : <span className="text-[13px] font-bold">{i + 1}</span>}
              </span>
              <div>
                <div className={`text-[16px] font-bold ${now ? 'text-brand-dark' : done ? '' : 'text-muted'}`}>{s.t}</div>
                <div className="text-[13px] text-muted">{s.s}</div>
              </div>
            </li>
          )
        })}
      </ol>
      <div className="grid gap-2">
        {order.items.map((it, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line pb-2 text-[15px]">
            <DishPhoto dish={it.dish} size={46} rounded={12} />
            <div className="min-w-0 flex-1">
              <div className="font-bold">{it.dish.name}</div>
              <div className="text-[13px] text-muted">
                {restaurantById[it.dish.restaurantId].name}
                {it.mods.length > 0 && ` · ${it.mods.join(', ')}`}
              </div>
            </div>
            <span className="tnum whitespace-nowrap font-bold">{fmtEur(it.dish.price)}</span>
          </div>
        ))}
      </div>
      <Totals total={order.total} budget={budget} />
      <p className="mt-3 text-center text-[13px] text-muted">Usa l&rsquo;orologio demo in alto per far avanzare lo stato.</p>
      {stage === 0 && (
        <button
          onClick={() => {
            setCart(order.items)
            setOrder(null)
          }}
          className="mt-2 min-h-11 w-full rounded-full border border-line text-[15px] font-bold text-muted hover:text-ink"
        >
          Modifica ordine
        </button>
      )}
    </div>
  )
}

/* ---------- My Diet: consenso e profilo ---------- */

function Diet({ consent, setConsent, analyticsConsent, setAnalyticsConsent, profile, setProfile, setScreen, reminders, setReminders }) {
  const [agree, setAgree] = useState(false)
  const [agree2, setAgree2] = useState(analyticsConsent)
  const [draft, setDraft] = useState('')
  const [saved, setSaved] = useState(false)

  if (!consent)
    return (
      <div className="px-5 pb-6 pt-2" id="consent">
        <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Icon name="lock" size={26} />
        </span>
        <h2 className="mt-3 text-[24px] font-bold leading-tight">I tuoi dati sulla salute restano tuoi</h2>
        <p className="mt-2 text-[15px] text-muted">
          Per consigliarti piatti sicuri My Diet usa allergie, intolleranze e dieta. Sono dati sanitari, una categoria particolare per l&rsquo;art. 9 del GDPR: li trattiamo solo con il tuo consenso esplicito.
        </p>
        <ul className="mt-4 grid gap-2.5 text-[15px]">
          {[
            ['shield', 'Li usiamo solo per filtrare i piatti e scegliere le modifiche ammesse.'],
            ['users', 'Alfa Advisory non li vede: riceve solo dati aggregati e anonimi.'],
            ['chef', 'Il ristorante riceve solo le modifiche del tuo piatto, non il tuo profilo.'],
            ['reset', 'Puoi modificarli o revocare il consenso quando vuoi, da questa pagina.'],
          ].map(([i, t]) => (
            <li key={t} className="flex gap-3">
              <Icon name={i} size={20} className="mt-0.5 shrink-0 text-leaf" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <label className="mt-5 flex gap-3 rounded-[20px] border-2 border-brand p-3 text-[15px] font-semibold">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>Acconsento esplicitamente al trattamento dei miei dati relativi alla salute per ricevere consigli personalizzati (art. 9, par. 2, lett. a GDPR). Obbligatorio per My Diet.</span>
        </label>
        <label className="mt-2 flex gap-3 rounded-2xl border border-line p-3 text-[14px]">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]" checked={agree2} onChange={(e) => setAgree2(e.target.checked)} />
          <span>Facoltativo: le mie richieste al companion possono essere usate in forma anonima e aggregata per aiutare i ristoranti a migliorare il menu.</span>
        </label>
        <button
          disabled={!agree}
          onClick={() => {
            setConsent(true)
            setAnalyticsConsent(agree2)
            setProfile(SAMPLE_PROFILE)
          }}
          className="mt-4 min-h-12 w-full rounded-full bg-brand text-[16px] font-bold text-white hover:bg-brand-dark disabled:bg-line disabled:text-muted"
        >
          Acconsento e continua
        </button>
        <button onClick={() => setScreen('home')} className="mt-2 min-h-11 w-full rounded-full text-[15px] font-semibold text-muted">
          Continua senza My Diet
        </button>
        <p className="mt-2 text-[12px] leading-snug text-muted">Titolare del trattamento: Foodracers. Informativa completa disponibile nell&rsquo;app (non inclusa nella demo).</p>
      </div>
    )

  const toggle = (key, v) => {
    setSaved(false)
    setProfile((p) => ({ ...p, [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] }))
  }
  const addAvoid = () => {
    const v = draft.trim().toLowerCase()
    if (v && !profile.avoid.includes(v)) setProfile((p) => ({ ...p, avoid: [...p.avoid, v] }))
    setDraft('')
    setSaved(false)
  }

  return (
    <div className="px-5 pb-6 pt-2" id="diet-profile">
      <div className="flex items-center justify-between">
        <h2 className="text-[24px] font-bold">My Diet</h2>
        <span className="flex items-center gap-1 rounded-full bg-leaf-soft px-2.5 py-1 text-[12px] font-bold text-leaf">
          <Icon name="shield" size={14} /> Consenso attivo
        </span>
      </div>
      <p className="text-[13px] text-muted">Profilo di esempio precompilato per la demo: modificalo liberamente.</p>

      <Section title="Allergie" hint="I 14 allergeni del Reg. UE 1169/2011">
        <div className="grid grid-cols-2 gap-1.5">
          {ALLERGENS.map((a) => (
            <label key={a} className={`flex min-h-10 items-center gap-2 rounded-xl border px-2.5 text-[14px] font-semibold ${profile.allergies.includes(a) ? 'border-danger bg-danger-soft text-danger' : 'border-line'}`}>
              <input type="checkbox" className="size-4 shrink-0 accent-[var(--color-danger)]" checked={profile.allergies.includes(a)} onChange={() => toggle('allergies', a)} />
              {a}
            </label>
          ))}
        </div>
      </Section>
      <Section title="Intolleranze">
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(INTOLERANCES).map((i) => (
            <Chip key={i} on={profile.intolerances.includes(i)} onClick={() => toggle('intolerances', i)}>
              {i}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Tipo di dieta">
        <div className="grid grid-cols-2 gap-1.5">
          {DIETS.map((d) => (
            <button
              key={d.id}
              onClick={() => {
                setProfile((p) => ({ ...p, diet: d.id }))
                setSaved(false)
              }}
              aria-pressed={profile.diet === d.id}
              className={`min-h-11 rounded-xl border text-[15px] font-bold ${profile.diet === d.id ? 'border-brand bg-brand text-white' : 'border-line'}`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Ingredienti da evitare" hint="Il companion chiede la modifica al ristorante, se prevista; altrimenti esclude il piatto">
        <div className="flex flex-wrap gap-1.5">
          {profile.avoid.map((a) => (
            <button key={a} onClick={() => toggle('avoid', a)} className="flex min-h-9 items-center gap-1 rounded-full bg-brand px-3 text-[14px] font-semibold text-white">
              {a} <Icon name="x" size={14} />
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            addAvoid()
          }}
        >
          <input id="avoid-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="es. cipolla, coriandolo" className="min-h-11 flex-1 rounded-xl border border-line px-3 text-[16px] outline-none focus:border-brand" />
          <button className="min-h-11 rounded-full bg-brand px-4 text-[15px] font-medium text-white">Aggiungi</button>
        </form>
      </Section>
      <Section title="Gusti">
        <div className="flex flex-wrap gap-1.5">
          {TASTES.map((t) => (
            <Chip key={t.id} on={profile.tastes.includes(t.id)} onClick={() => toggle('tastes', t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Promemoria serale" hint={`Il companion ti scrive alle ${company.rules.reminders.join(' e alle ')}, solo nei giorni con la cena offerta e solo se non hai ancora ordinato.`}>
        <button
          role="switch"
          aria-checked={reminders}
          onClick={() => setReminders((v) => !v)}
          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-line px-3 text-left"
        >
          <span className="flex items-center gap-2 text-[15px] font-semibold">
            <Icon name="bell" size={18} className="text-brand" /> {reminders ? 'Promemoria attivi' : 'Promemoria disattivati'}
          </span>
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${reminders ? 'bg-brand' : 'bg-line'}`}>
            <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${reminders ? 'left-[22px]' : 'left-0.5'}`} />
          </span>
        </button>
      </Section>
      <button
        onClick={() => {
          setSaved(true)
          setTimeout(() => setScreen('home'), 500)
        }}
        className="mt-5 min-h-12 w-full rounded-full bg-brand text-[16px] font-bold text-white hover:bg-brand-dark"
      >
        {saved ? 'Salvato ✓' : 'Salva e chiedi al companion'}
      </button>
      <button
        onClick={() => {
          setConsent(false)
          setProfile({ allergies: [], intolerances: [], diet: 'onnivora', avoid: [], tastes: [] })
        }}
        className="mt-2 min-h-11 w-full text-[14px] font-semibold text-muted underline"
      >
        Revoca il consenso e cancella il profilo
      </button>
    </div>
  )
}

function Section({ title, hint, children }) {
  return (
    <div className="mt-5">
      <div className="text-[16px] font-bold">{title}</div>
      {hint && <div className="mb-2 text-[13px] text-muted">{hint}</div>}
      {!hint && <div className="mb-2" />}
      {children}
    </div>
  )
}

function Chip({ on, onClick, children }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`min-h-10 rounded-full border px-3.5 text-[14px] font-semibold ${on ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>
      {children}
    </button>
  )
}
