import { useMemo, useState } from 'react'
import { Bar, Card, CornerBlob, Icon, IconBadge, Label, Tag } from '../components/ui.jsx'
import { DishPhoto, RestaurantLogo } from '../components/art.jsx'
import {
  MONTH_LABEL, TONIGHT, WEEKDAYS, WEEKDAYS_SHORT, company, dishById, dishes, fmtEur, fmtEur0, fmtNum, fmtPct,
  nightsLabel, ordersData, restaurants, toMin,
} from '../lib/data.js'

const BIG_PLATFORM = 0.33
const DEADLINE = toMin(company.rules.orderDeadline)

export default function Restaurant({ clock, order }) {
  const [rid, setRid] = useState('trattoria-rossi')
  const r = restaurants.find((x) => x.id === rid)
  const onDuty = r.nights.includes(TONIGHT.weekday)
  const closed = clock >= DEADLINE

  const tonight = useMemo(() => {
    const items = ordersData.tonightOrders.filter((o) => o.restaurantId === rid).flatMap((o) => o.items)
    const mine = order ? order.items.filter((it) => it.dish.restaurantId === rid).map((it) => ({ dishId: it.dish.id, mods: it.mods, mine: true })) : []
    const all = [...items, ...mine]
    const byDish = {}
    const byMod = {}
    for (const it of all) {
      byDish[it.dishId] = (byDish[it.dishId] || 0) + 1
      for (const m of it.mods) byMod[`${dishById[it.dishId].name}: ${m}`] = (byMod[`${dishById[it.dishId].name}: ${m}`] || 0) + 1
    }
    const menu = dishes.filter((d) => d.restaurantId === rid)
    return {
      total: all.length,
      mine: mine.length,
      rows: menu.map((d) => ({ d, n: byDish[d.id] || 0 })).sort((a, b) => b.n - a.n),
      mods: Object.entries(byMod).sort((a, b) => b[1] - a[1]),
    }
  }, [rid, order])

  const month = useMemo(() => {
    const os = ordersData.orders.filter((o) => o.restaurantId === rid)
    const items = os.flatMap((o) => o.items)
    const gross = os.reduce((s, o) => s + o.total, 0)
    const fee = gross * r.commission
    const nights = new Set(os.map((o) => o.date)).size
    return { dishes: items.length, gross, fee, net: gross - fee, nights, lost: gross * (BIG_PLATFORM - r.commission) }
  }, [rid, r.commission])

  const maxRow = Math.max(1, ...tonight.rows.map((x) => x.n))
  const nextNight = (() => {
    for (let i = 1; i <= 7; i++) {
      const wd = (TONIGHT.weekday + i) % 7
      if (r.nights.includes(wd)) return { wd, day: 10 + i }
    }
  })()

  return (
    <div className="relative">
    <CornerBlob className="pointer-events-none absolute left-0 top-0 hidden w-[200px] 2xl:block" />
    <div className="relative mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Label>Area ristoratori · {r.area}, Milano</Label>
          <h1 className="flex items-center gap-4 text-[clamp(34px,3.6vw,48px)] font-bold leading-[1.08]">
            <RestaurantLogo id={r.id} size={64} />
            {r.name}
          </h1>
          <p className="text-[18px] text-muted">
            Le tue sere fisse: <b className="text-ink">{nightsLabel(r.nights)}</b> · commissione Foodracers <b className="text-ink">{fmtPct(r.commission)}</b>
          </p>
        </div>
        <label className="flex items-center gap-2 text-[15px] font-semibold text-muted">
          Vedi come
          <select id="restaurant-select" value={rid} onChange={(e) => setRid(e.target.value)} className="min-h-11 rounded-full border border-line bg-white px-4 text-[16px] font-medium text-ink shadow-[0_4px_18px_rgba(0,0,0,0.05)]">
            {restaurants.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card id="tonight-card">
          {onDuty ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Label>Stasera, {TONIGHT.label}</Label>
                  <div className="flex items-baseline gap-3">
                    <span className="tnum text-[76px] font-bold leading-none text-brand">{tonight.total}</span>
                    <span className="text-[22px] font-bold">piatti prenotati</span>
                  </div>
                  {tonight.mine > 0 && <div className="mt-1 text-[15px] font-semibold text-leaf">+{tonight.mine} appena ordinato da Giulia (vista Dipendente)</div>}
                </div>
                <div className="grid gap-2 text-[16px]">
                  <div className="flex items-center gap-2 rounded-full bg-paper px-4 py-2.5">
                    <Icon name="truck" className="text-brand" />
                    Ritiro del Racer <b className="tnum">{r.pickupTime}</b>
                  </div>
                  <div className="flex items-center gap-2 rounded-full bg-paper px-4 py-2.5">
                    <Icon name="pin" className="text-brand" />
                    {company.name}, {company.site}
                  </div>
                </div>
              </div>
              <div className={`mt-4 flex items-center gap-3 rounded-2xl px-4 py-3 text-[17px] font-bold ${closed ? 'bg-leaf-soft text-leaf' : 'bg-warn-soft text-warn'}`}>
                <Icon name={closed ? 'check' : 'clock'} size={22} stroke={closed ? 3 : 2} />
                {closed ? 'Ordini chiusi alle 18:30. Ordini confermati: puoi iniziare a preparare.' : 'Ordini aperti fino alle 18:30: il numero può ancora crescere.'}
              </div>
              <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <div>
                  <Label className="mb-2">Dettaglio per piatto</Label>
                  <div className="grid gap-2.5">
                    {tonight.rows.map(({ d, n }) => (
                      <div key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                        <DishPhoto dish={d} size={44} rounded={12} className="row-span-2" />
                        <span className="truncate text-[16px] font-semibold">{d.name}</span>
                        <span className="tnum text-[18px] font-bold">{n}</span>
                        <div className="col-span-2">
                          <Bar value={n} max={maxRow} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-2">Modifiche richieste</Label>
                  {tonight.mods.length === 0 && <p className="text-[15px] text-muted">Nessuna modifica.</p>}
                  <ul className="grid gap-1.5">
                    {tonight.mods.map(([k, n]) => (
                      <li key={k} className="flex justify-between gap-3 rounded-xl bg-paper px-3 py-2 text-[15px]">
                        <span>{k}</span>
                        <b className="tnum whitespace-nowrap">× {n}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[13px] text-muted">Solo modifiche che hai indicato come possibili nel menu.</p>
                </div>
              </div>
            </>
          ) : (
            <div className="py-6">
              <Label>Stasera, {TONIGHT.label}</Label>
              <div className="mt-1 text-[30px] font-bold leading-tight">Stasera non sei di turno</div>
              <p className="mt-2 text-[18px] text-muted">
                Prossima sera: <b className="text-ink">{WEEKDAYS[nextNight.wd]} {nextNight.day} dicembre</b>. Gli ordini si aprono la mattina e chiudono alle 18:30.
              </p>
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <IconBadge name="calendar" />
            <h2 className="text-[20px] font-bold">Calendario sere fisse</h2>
          </div>
          <p className="text-[15px] text-muted">Rotazione concordata: sai in anticipo in quali sere cucinare per l&rsquo;ufficio.</p>
          <Calendar r={r} />
          <div className="mt-4 flex flex-wrap gap-4 text-[14px] text-muted">
            <span className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-brand" /> tua sera fissa</span>
            <span className="flex items-center gap-1.5"><span className="size-3.5 rounded border-2 border-ink" /> oggi</span>
            <span className="flex items-center gap-1.5"><span className="size-3.5 rounded bg-paper" /> altri ristoranti</span>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <Label>Riepilogo {MONTH_LABEL}</Label>
          <div className="mt-2 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ['Piatti venduti', fmtNum(month.dishes), `in ${month.nights} sere`],
              ['Incasso lordo', fmtEur0(month.gross), 'prezzi di menu'],
              [`Commissione (${fmtPct(r.commission)})`, fmtEur0(month.fee), 'a Foodracers'],
              ['Netto per te', fmtEur0(month.net), 'bonifico il 5 del mese'],
            ].map(([l, v, s], i) => (
              <div key={l}>
                <div className="text-[14px] font-semibold text-muted">{l}</div>
                <div className={`tnum text-[30px] font-bold leading-tight ${i === 3 ? 'text-brand' : ''}`}>{v}</div>
                <div className="text-[13px] text-muted">{s}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-2">
            <CompareRow label={`Foodracers for Business (${fmtPct(r.commission)})`} value={month.net} max={month.gross} color="var(--color-brand)" />
            <CompareRow label={`Piattaforma con commissione del ${fmtPct(BIG_PLATFORM)}`} value={month.gross * (1 - BIG_PLATFORM)} max={month.gross} color="#c4c4c4" />
          </div>
          <div className="mt-4 rounded-[20px] bg-brand-soft px-4 py-3 text-[17px] font-medium text-brand-dark">
            Con una commissione del 33% avresti incassato <b className="tnum">{fmtEur(month.lost)}</b> in meno.
          </div>
        </Card>
        <Insights r={r} />
      </div>
    </div>
    </div>
  )
}

function CompareRow({ label, value, max, color }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
      <span className="text-[15px] font-semibold">{label}</span>
      <span className="tnum text-[16px] font-bold">{fmtEur0(value)}</span>
      <div className="col-span-2">
        <Bar value={value} max={max} color={color} height={14} />
      </div>
    </div>
  )
}

function Calendar({ r }) {
  // Settimane dal 7 al 20 dicembre 2026 (il 7 è lunedì)
  const weeks = [7, 14].map((start) => Array.from({ length: 7 }, (_, i) => ({ day: start + i, wd: (i + 1) % 7 })))
  return (
    <div className="mt-4 grid gap-2">
      <div className="grid grid-cols-7 gap-1.5 text-center text-[13px] font-bold text-muted">
        {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
          <span key={wd}>{WEEKDAYS_SHORT[wd]}</span>
        ))}
      </div>
      {weeks.map((w) => (
        <div key={w[0].day} className="grid grid-cols-7 gap-1.5">
          {w.map(({ day, wd }) => {
            const mine = r.nights.includes(wd)
            const today = day === 10
            const weekend = wd === 0 || wd === 6
            const others = restaurants.filter((x) => x.nights.includes(wd) && x.id !== r.id).length
            return (
              <div
                key={day}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl text-[18px] font-bold ${mine ? 'bg-brand text-white' : weekend ? 'text-line' : 'bg-paper text-muted'} ${today ? 'ring-[3px] ring-ink ring-offset-2' : ''}`}
                title={mine ? 'Tua sera fissa' : weekend ? 'Servizio non attivo' : `${others} altri ristoranti di turno`}
              >
                <span className="tnum">{day}</span>
                {mine && <span className="text-[11px] font-bold opacity-90">{today ? 'stasera' : 'turno'}</span>}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function Insights({ r }) {
  const tags = ['senza glutine', 'vegano', 'senza lattosio', 'leggero', 'proteico']
  const menu = dishes.filter((d) => d.restaurantId === r.id)
  const highlights = r.nights.map((wd) => {
    const s = ordersData.companionStats[wd]
    const [tag, share] = Object.entries(s.share).filter(([t]) => tags.includes(t)).sort((a, b) => b[1] - a[1])[0]
    return { wd, tag, share, have: menu.filter((d) => d.tags.includes(tag)).length, requests: s.requests }
  })
  // Messaggio chiave: la sera con la richiesta "speciale" più alta (non "leggero", che è sempre alta)
  const key = r.nights
    .map((wd) => ({ wd, share: ordersData.companionStats[wd].share['senza glutine'] }))
    .sort((a, b) => b.share - a.share)[0]
  const gf = menu.filter((d) => d.tags.includes('senza glutine')).length
  const wdShown = r.nights.includes(TONIGHT.weekday) ? TONIGHT.weekday : r.nights[0]
  const stats = ordersData.companionStats[wdShown].share

  return (
    <Card>
      <div className="flex items-center gap-2">
        <IconBadge name="spark" tone="sky" />
        <h2 className="text-[20px] font-bold">Cosa chiedono i dipendenti</h2>
      </div>
      <p className="text-[15px] text-muted">Richieste al companion, in forma anonima e aggregata, nelle tue sere.</p>
      <div className="mt-3 rounded-2xl bg-brand-soft px-4 py-3 text-[18px] font-bold leading-snug text-brand-dark">
        Il {WEEKDAYS[key.wd]} il {fmtPct(key.share)} ha chiesto opzioni senza glutine. Nel tuo menu ce ne sono {gf} su {menu.length}.
      </div>
      <Label className="mb-2 mt-4">Richieste del {WEEKDAYS[wdShown]}, per tipo</Label>
      <div className="grid gap-2">
        {tags.map((t) => (
          <div key={t} className="grid grid-cols-[8.5em_minmax(0,1fr)_3em] items-center gap-3">
            <Tag>{t}</Tag>
            <Bar value={stats[t]} max={0.5} color={t === 'senza glutine' ? 'var(--color-brand)' : '#e2e2e2'} height={12} />
            <span className="tnum text-right text-[15px] font-bold">{fmtPct(stats[t])}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-muted">
        Su {fmtNum(highlights.reduce((s, h) => s + h.requests, 0))} richieste a {MONTH_LABEL}. Nessun dato personale: solo conteggi per sera.
      </p>
    </Card>
  )
}
