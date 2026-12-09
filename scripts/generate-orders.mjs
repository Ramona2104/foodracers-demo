// Genera src/data/orders.json: un mese di ordini finti (novembre 2026),
// gli ordini di "stasera" (giovedì 10 dicembre 2026) e le statistiche
// aggregate delle richieste al companion. Deterministico: stesso seed, stessi dati.
// Uso: node scripts/generate-orders.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(here, '..', 'src', 'data')
const restaurants = JSON.parse(readFileSync(path.join(dataDir, 'restaurants.json'), 'utf8'))
const dishes = JSON.parse(readFileSync(path.join(dataDir, 'dishes.json'), 'utf8'))
const company = JSON.parse(readFileSync(path.join(dataDir, 'company.json'), 'utf8'))

let seed = 20261110
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
const weighted = (items, w) => {
  const tot = items.reduce((s, it) => s + w(it), 0)
  let r = rnd() * tot
  for (const it of items) if ((r -= w(it)) <= 0) return it
  return items[items.length - 1]
}

const BUDGET = company.rules.budgetPerDinner
const MONTH = { year: 2026, month: 11 } // novembre
const TONIGHT = '2026-12-10' // giovedì

// 120 dipendenti: E001 è Giulia (la protagonista della demo). 26 non hanno mai ordinato.
const employees = Array.from({ length: company.employeesEnrolled }, (_, i) => ({
  id: 'E' + String(i + 1).padStart(3, '0'),
  weight: i >= 94 ? 0 : i < 20 ? 3.2 : i < 55 ? 1.6 : 0.7,
}))

// Popolarità dei piatti (alcuni vanno più di altri)
const popularity = Object.fromEntries(dishes.map((d) => [d.id, 0.6 + rnd() * 1.4]))
popularity.tr1 = 2.2
popularity.bl1 = 2.4
popularity.vc1 = 2.0
popularity.ip2 = 1.9
popularity.tr5 = 1.8

const dishesOf = (rid) => dishes.filter((d) => d.restaurantId === rid)
const onDuty = (weekday) => restaurants.filter((r) => r.nights.includes(weekday))

function makeItem(d) {
  const mods = d.modifications.length && rnd() < 0.27 ? [pick(d.modifications)] : []
  return { dishId: d.id, qty: 1, mods }
}

function makeOrder(date, emp, rest) {
  const first = weighted(dishesOf(rest.id), (d) => popularity[d.id])
  const items = [makeItem(first)]
  let total = first.price
  if (rnd() < 0.3) {
    const extra = dishesOf(rest.id).filter((d) => d.id !== first.id && d.price + total <= BUDGET)
    if (extra.length) {
      const d = weighted(extra, (x) => popularity[x.id])
      items.push(makeItem(d))
      total += d.price
    }
  }
  return { date, employeeId: emp.id, restaurantId: rest.id, items, total }
}

const pad = (n) => String(n).padStart(2, '0')
const orders = []
const baseByWeekday = { 1: 36, 2: 43, 3: 47, 4: 52, 5: 22 }
const daysInMonth = new Date(Date.UTC(MONTH.year, MONTH.month, 0)).getUTCDate()
let n = 0
for (let day = 1; day <= daysInMonth; day++) {
  const wd = new Date(Date.UTC(MONTH.year, MONTH.month - 1, day)).getUTCDay()
  if (wd === 0 || wd === 6) continue
  const date = `${MONTH.year}-${pad(MONTH.month)}-${pad(day)}`
  const count = baseByWeekday[wd] + Math.round((rnd() - 0.5) * 12)
  const used = new Set()
  const duty = onDuty(wd)
  for (let i = 0; i < count; i++) {
    let emp
    do emp = weighted(employees, (e) => e.weight)
    while (used.has(emp.id))
    used.add(emp.id)
    const o = makeOrder(date, emp, pick(duty))
    o.id = 'O' + String(++n).padStart(5, '0')
    orders.push(o)
  }
}

// Stasera: target di piatti prenotati per ristorante (Giulia E001 non ha ancora ordinato)
const targets = { 'trattoria-rossi': 18, 'verde-cucina': 21, 'il-pescato': 15 }
const tonight = []
const usedTonight = new Set(['E001'])
for (const [rid, target] of Object.entries(targets)) {
  const rest = restaurants.find((r) => r.id === rid)
  let dishesCount = 0
  while (dishesCount < target) {
    let emp
    do emp = weighted(employees, (e) => e.weight)
    while (usedTonight.has(emp.id))
    usedTonight.add(emp.id)
    const o = makeOrder(TONIGHT, emp, rest)
    if (dishesCount + o.items.length > target) o.items = o.items.slice(0, 1)
    o.total = o.items.reduce((s, it) => s + dishes.find((d) => d.id === it.dishId).price, 0)
    dishesCount += o.items.length
    o.id = 'T' + String(tonight.length + 1).padStart(4, '0')
    tonight.push(o)
  }
}

// Richieste al companion, aggregate e anonime, per sera della settimana
const tagBase = {
  'senza glutine': 0.11,
  vegano: 0.14,
  vegetariano: 0.19,
  'senza lattosio': 0.15,
  leggero: 0.31,
  proteico: 0.21,
}
const tagBoost = { 4: { 'senza glutine': 0.3 }, 1: { proteico: 0.29 }, 5: { leggero: 0.18, proteico: 0.27 } }
const companionStats = {}
for (const wd of [1, 2, 3, 4, 5]) {
  const dinners = orders.filter((o) => new Date(o.date + 'T12:00:00Z').getUTCDay() === wd).length
  const requests = Math.round(dinners * (0.55 + rnd() * 0.1))
  const share = {}
  for (const [tag, p] of Object.entries(tagBase)) {
    const prob = tagBoost[wd]?.[tag] ?? p
    let hits = 0
    for (let i = 0; i < requests; i++) if (rnd() < prob) hits++
    share[tag] = Math.round((hits / requests) * 100) / 100
  }
  companionStats[wd] = { requests, share }
}
// Fissiamo il dato chiave della demo: giovedì, 30% senza glutine
companionStats[4].share['senza glutine'] = 0.3

const out = {
  generatedWith: 'scripts/generate-orders.mjs (seed 20261110)',
  month: `${MONTH.year}-${pad(MONTH.month)}`,
  tonight: TONIGHT,
  orders,
  tonightOrders: tonight,
  companionStats,
}
writeFileSync(path.join(dataDir, 'orders.json'), JSON.stringify(out))
const spend = orders.reduce((s, o) => s + o.total, 0)
console.log(
  `ordini novembre: ${orders.length}, dipendenti attivi: ${new Set(orders.map((o) => o.employeeId)).size}, spesa: ${spend} €, stasera: ${tonight.length} ordini`,
)
