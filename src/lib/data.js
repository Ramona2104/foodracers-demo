import restaurants from '../data/restaurants.json'
import dishes from '../data/dishes.json'
import company from '../data/company.json'
import ordersData from '../data/orders.json'

export { restaurants, dishes, company, ordersData }

// I 14 allergeni del Reg. UE 1169/2011, allegato II
export const ALLERGENS = [
  'glutine', 'crostacei', 'uova', 'pesce', 'arachidi', 'soia', 'latte',
  'frutta a guscio', 'sedano', 'senape', 'sesamo', 'solfiti', 'lupini', 'molluschi',
]
export const INTOLERANCES = { lattosio: 'latte', glutine: 'glutine', solfiti: 'solfiti' }
export const DIETS = [
  { id: 'onnivora', label: 'Onnivora' },
  { id: 'vegetariana', label: 'Vegetariana' },
  { id: 'vegana', label: 'Vegana' },
  { id: 'pescetariana', label: 'Pescetariana' },
]
export const FILTER_TAGS = ['vegano', 'vegetariano', 'senza glutine', 'senza lattosio', 'leggero', 'proteico']
export const TASTES = [
  { id: 'leggero', label: 'Piatti leggeri' },
  { id: 'proteico', label: 'Più proteine' },
  { id: 'bilanciato', label: 'Pasto bilanciato' },
  { id: 'pesce', label: 'Mi piace il pesce' },
]

export const WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']
export const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab']

// La demo è ambientata giovedì 10 dicembre 2026
export const TONIGHT = { iso: ordersData.tonight, weekday: 4, label: 'giovedì 10 dicembre' }
export const MONTH_LABEL = 'novembre 2026'

export const restaurantById = Object.fromEntries(restaurants.map((r) => [r.id, r]))
export const dishById = Object.fromEntries(dishes.map((d) => [d.id, d]))
export const tonightRestaurants = restaurants.filter((r) => r.nights.includes(TONIGHT.weekday))
export const tonightDishes = dishes.filter((d) => restaurantById[d.restaurantId].nights.includes(TONIGHT.weekday))

const eur = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })
const eur0 = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const num = new Intl.NumberFormat('it-IT')
export const fmtEur = (v) => eur.format(v)
export const fmtEur0 = (v) => eur0.format(v)
export const fmtNum = (v) => num.format(v)
export const fmtPct = (v) => `${Math.round(v * 100)}%`

export const fmtTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const weekdayOf = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay()
export const nightsLabel = (nights) => {
  const names = nights.map((n) => WEEKDAYS[n])
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names.at(-1) : names[0]
}

// Profilo di esempio di Giulia, proposto dopo il consenso
export const SAMPLE_PROFILE = {
  allergies: ['frutta a guscio'],
  intolerances: [],
  diet: 'onnivora',
  avoid: ['peperoni'],
  tastes: ['leggero'],
}
export const EMPTY_PROFILE = { allergies: [], intolerances: [], diet: 'onnivora', avoid: [], tastes: [] }
