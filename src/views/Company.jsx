import { useMemo, useState } from 'react'
import { Bar, Card, CornerBlob, Icon, IconBadge, Label } from '../components/ui.jsx'
import {
  MONTH_LABEL, WEEKDAYS, WEEKDAYS_SHORT, company, dishById, fmtEur, fmtEur0, fmtNum, fmtPct, ordersData, restaurantById,
  restaurants, weekdayOf,
} from '../lib/data.js'

export default function Company({ budget, setBudget }) {
  const [toast, setToast] = useState(false)
  const { rules, billing } = company

  const s = useMemo(() => {
    const os = ordersData.orders
    const spend = os.reduce((a, o) => a + o.total, 0)
    const active = new Set(os.map((o) => o.employeeId)).size
    const dates = [...new Set(os.map((o) => o.date))]
    const byWd = [1, 2, 3, 4, 5].map((wd) => {
      const n = os.filter((o) => weekdayOf(o.date) === wd).length
      const nights = dates.filter((d) => weekdayOf(d) === wd).length
      return { wd, n, nights, avg: n / nights }
    })
    const wellness = os.filter((o) => o.items.some((it) => ['leggero', 'bilanciato'].some((t) => dishById[it.dishId].tags.includes(t)))).length / os.length
    const byRest = restaurants
      .map((r) => {
        const ro = os.filter((o) => o.restaurantId === r.id)
        return { r, dinners: ro.length, amount: ro.reduce((a, o) => a + o.total, 0) }
      })
      .filter((x) => x.dinners)
    const dishCount = {}
    for (const o of os) for (const it of o.items) dishCount[it.dishId] = (dishCount[it.dishId] || 0) + 1
    const top = Object.entries(dishCount).sort((a, b) => b[1] - a[1]).slice(0, 4)
    return { spend, active, dinners: os.length, nights: dates.length, byWd, wellness, byRest, top }
  }, [])

  const fee = s.dinners * billing.serviceFeePerDinner
  const feeVat = fee * 0.22
  const mealsVat = s.spend - s.spend / (1 + billing.vatRate)
  const invoiceTotal = s.spend + fee + feeVat
  const usedPct = s.spend / rules.monthlyBudget
  const peak = [...s.byWd].sort((a, b) => b.avg - a.avg)[0]
  const maxWd = peak.avg

  return (
    <div className="relative">
    <CornerBlob className="pointer-events-none absolute left-0 top-0 hidden w-[200px] 2xl:block" />
    <div className="relative mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Label>Cruscotto HR · {MONTH_LABEL}</Label>
          <h1 className="text-[clamp(34px,3.6vw,48px)] font-bold leading-[1.08]">
            {company.name} – <span className="text-brand">{company.site}</span>
          </h1>
          <p className="text-[18px] text-muted">
            {company.employeesEnrolled} dipendenti nel programma cene · {company.address}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4" id="kpi">
        <Kpi label="Dipendenti attivi nel mese" value={fmtNum(s.active)} sub={`su ${company.employeesEnrolled} iscritti (${fmtPct(s.active / company.employeesEnrolled)})`} />
        <Kpi label="Cene ordinate" value={fmtNum(s.dinners)} sub={`in ${s.nights} sere lavorative`} />
        <Kpi label="Spesa del mese" value={fmtEur0(s.spend)} sub={`${fmtPct(usedPct)} del budget di ${fmtEur0(rules.monthlyBudget)}`}>
          <div className="mt-2">
            <Bar value={s.spend} max={rules.monthlyBudget} color="var(--color-brand)" height={10} />
          </div>
        </Kpi>
        <Kpi label="Spesa media per cena" value={fmtEur(s.spend / s.dinners)} sub={`tetto ${fmtEur0(rules.budgetPerDinner)} a persona`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="text-[22px] font-bold leading-tight">
            Il {WEEKDAYS[peak.wd]} è la sera più lunga: {Math.round(peak.avg)} cene in media
          </h2>
          <p className="text-[15px] text-muted">Cene medie per sera della settimana, {MONTH_LABEL}</p>
          <div className="mt-5 grid h-[260px] grid-cols-5 items-end gap-4 border-b-2 border-ink pb-0">
            {s.byWd.map((x) => (
              <div key={x.wd} className="flex h-full flex-col items-center justify-end gap-1.5">
                <span className="tnum text-[20px] font-bold">{Math.round(x.avg)}</span>
                <div className="w-full rounded-t-xl" style={{ height: `${(x.avg / maxWd) * 82}%`, background: x.wd === peak.wd ? 'var(--color-brand)' : '#e2e2e2' }} />
              </div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-5 gap-4 text-center">
            {s.byWd.map((x) => (
              <div key={x.wd}>
                <div className="text-[16px] font-bold">{WEEKDAYS_SHORT[x.wd]}</div>
                <div className="tnum text-[13px] text-muted">{fmtNum(x.n)} in {x.nights} sere</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <IconBadge name="heart" tone="sky" />
            <h2 className="text-[20px] font-bold">Indicatore benessere</h2>
          </div>
          <div className="mt-3 flex items-center gap-5">
            <Ring value={s.wellness} />
            <p className="text-[17px] leading-snug">
              <b>{fmtPct(s.wellness)}</b> delle cene contiene almeno un piatto con tag <b>leggero</b> o <b>bilanciato</b>.
            </p>
          </div>
          <Label className="mb-2 mt-5">Piatti più ordinati</Label>
          <ul className="grid gap-1.5">
            {s.top.map(([id, n]) => (
              <li key={id} className="flex justify-between gap-3 text-[15px]">
                <span>
                  {dishById[id].name} <span className="text-muted">· {restaurantById[dishById[id].restaurantId].name}</span>
                </span>
                <b className="tnum">{n}</b>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex gap-2 rounded-2xl bg-paper p-3 text-[13px] text-muted">
            <Icon name="lock" size={16} className="mt-0.5 shrink-0" />
            L&rsquo;azienda vede solo dati aggregati. Profili My Diet, allergie e intolleranze dei dipendenti non sono mai visibili.
          </p>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card>
          <h2 className="text-[20px] font-bold">Regole del programma</h2>
          <div className="mt-3 grid gap-3 text-[16px]">
            <RuleRow label="Budget per cena">
              <div className="flex items-center gap-2">
                <button onClick={() => setBudget((b) => Math.max(15, b - 5))} aria-label="Riduci budget" className="grid size-10 place-items-center rounded-xl bg-paper">
                  <Icon name="minus" size={16} />
                </button>
                <b className="tnum w-20 text-center text-[20px]">{fmtEur0(budget)}</b>
                <button onClick={() => setBudget((b) => Math.min(50, b + 5))} aria-label="Aumenta budget" className="grid size-10 place-items-center rounded-xl bg-paper">
                  <Icon name="plus" size={16} />
                </button>
              </div>
            </RuleRow>
            <RuleRow label="Chi può ordinare">
              <b>chi resta in ufficio {rules.minimumStayLabel}</b>
            </RuleRow>
            <RuleRow label="Giorni attivi">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                  <span key={wd} className={`grid h-9 w-10 place-items-center rounded-full text-[13px] font-medium ${rules.activeDays.includes(wd) ? 'bg-brand text-white' : 'bg-paper text-muted'}`} title={WEEKDAYS[wd]}>
                    {WEEKDAYS_SHORT[wd]}
                  </span>
                ))}
              </div>
            </RuleRow>
            <RuleRow label="Ordini entro">
              <b className="tnum">{rules.orderDeadline}</b>
            </RuleRow>
            <RuleRow label="Promemoria del companion">
              <b>
                <span className="tnum">{rules.reminders.join(' e ')}</span>, a chi non ha ordinato
              </b>
            </RuleRow>
            <RuleRow label="Consegna unica">
              <b>
                <span className="tnum">{rules.deliveryTime}</span>, {company.deliveryPoint.toLowerCase()}
              </b>
            </RuleRow>
          </div>
          <p className="mt-3 text-[13px] text-muted">Il budget modificato qui si aggiorna subito nella vista Dipendente.</p>
        </Card>

        <Card id="invoice">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <IconBadge name="receipt" />
              <h2 className="text-[20px] font-bold">Fattura unica di {MONTH_LABEL}</h2>
            </div>
            <button
              onClick={() => {
                setToast(true)
                setTimeout(() => setToast(false), 2600)
              }}
              className="flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-medium text-white hover:bg-brand-dark"
            >
              <Icon name="download" size={18} /> Scarica PDF
            </button>
          </div>
          {toast && <div className="rise mt-3 rounded-xl bg-leaf-soft px-3 py-2 text-[14px] font-semibold text-leaf">Demo: download simulato, nessun file reale.</div>}
          <div className="mt-4 rounded-2xl border border-line bg-paper/60 p-4">
            <div className="flex flex-wrap justify-between gap-2 text-[14px] text-muted">
              <span>
                N. <b className="text-ink">{billing.invoicePrefix}-11-0042</b> · 30/11/2026
              </span>
              <span>
                Intestata a <b className="text-ink">{company.name} S.r.l.</b>
              </span>
            </div>
            <div className="scroll mt-3 overflow-x-auto">
              <table className="w-full min-w-[440px] text-[15px]">
                <thead>
                  <tr className="border-b border-line text-left text-[13px] text-muted">
                    <th className="py-1.5 font-semibold">Voce</th>
                    <th className="py-1.5 text-right font-semibold">Cene</th>
                    <th className="py-1.5 text-right font-semibold">Importo</th>
                  </tr>
                </thead>
                <tbody>
                  {s.byRest.map(({ r, dinners, amount }) => (
                    <tr key={r.id} className="border-b border-line/70">
                      <td className="py-1.5">Cene · {r.name}</td>
                      <td className="tnum py-1.5 text-right">{dinners}</td>
                      <td className="tnum py-1.5 text-right">{fmtEur(amount)}</td>
                    </tr>
                  ))}
                  <tr className="border-b border-line/70">
                    <td className="py-1.5">Servizio Foodracers for Business ({fmtEur(billing.serviceFeePerDinner)} a cena)</td>
                    <td className="tnum py-1.5 text-right">{s.dinners}</td>
                    <td className="tnum py-1.5 text-right">{fmtEur(fee)}</td>
                  </tr>
                  <tr className="border-b border-line/70 text-muted">
                    <td className="py-1.5">IVA 22% sul servizio</td>
                    <td />
                    <td className="tnum py-1.5 text-right">{fmtEur(feeVat)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td className="pt-3 text-[17px] font-bold">Totale da pagare</td>
                    <td />
                    <td className="tnum pt-3 text-right text-[22px] font-bold">{fmtEur(invoiceTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-2 text-[13px] text-muted">
              Importi delle cene IVA 10% inclusa ({fmtEur(mealsVat)}). Pagamento a 30 giorni. Un solo documento al posto di {fmtNum(s.dinners)} note spese.
            </p>
          </div>
        </Card>
      </div>
    </div>
    </div>
  )
}

function Kpi({ label, value, sub, children }) {
  return (
    <Card className="p-5">
      <div className="text-[15px] font-semibold text-muted">{label}</div>
      <div className="tnum text-[clamp(28px,3vw,40px)] font-bold leading-tight">{value}</div>
      <div className="text-[14px] text-muted">{sub}</div>
      {children}
    </Card>
  )
}

function RuleRow({ label, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3 last:border-0">
      <span className="text-muted">{label}</span>
      {children}
    </div>
  )
}

function Ring({ value }) {
  const r = 46
  const c = 2 * Math.PI * r
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="shrink-0" aria-label={`${Math.round(value * 100)}%`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#e3f2f8" strokeWidth="14" />
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-sky)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} transform="rotate(-90 60 60)" />
      <text x="60" y="67" textAnchor="middle" fontSize="24" fontWeight="800" fill="var(--color-ink)">
        {Math.round(value * 100)}%
      </text>
    </svg>
  )
}
