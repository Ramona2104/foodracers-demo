// Motore del companion IA (simulato, funziona offline).
// 1. Legge il profilo My Diet e scarta i piatti con allergeni dichiarati o fuori dieta.
// 2. Interpreta il messaggio con parole chiave e applica i filtri richiesti.
// 3. Sceglie 1-2 piatti (possibilmente da ristoranti diversi) e compone la risposta.
// Regole di sicurezza: mai un piatto con allergeni dell'utente, mai modifiche
// che il ristorante non ha dichiarato possibili.
import { INTOLERANCES, restaurantById, fmtEur } from './data.js'

export function blockedAllergens(profile, consent) {
  if (!consent) return []
  const fromIntol = profile.intolerances.map((i) => INTOLERANCES[i]).filter(Boolean)
  return [...new Set([...profile.allergies, ...fromIntol])]
}

// Valuta un piatto rispetto al profilo: { ok, reason, autoMods }
export function checkDish(dish, profile, consent) {
  if (!consent) return { ok: true, autoMods: [] }
  const hit = dish.allergens.filter((a) => blockedAllergens(profile, consent).includes(a))
  if (hit.length) return { ok: false, reason: `Contiene ${hit.join(', ')}`, kind: 'allergen' }
  if (profile.diet === 'vegana' && !dish.tags.includes('vegano')) return { ok: false, reason: 'Non vegano', kind: 'diet' }
  if (profile.diet === 'vegetariana' && !dish.tags.includes('vegetariano'))
    return { ok: false, reason: 'Non vegetariano', kind: 'diet' }
  if (profile.diet === 'pescetariana' && dish.protein === 'carne') return { ok: false, reason: 'Contiene carne', kind: 'diet' }
  const autoMods = []
  for (const item of profile.avoid) {
    const word = item.toLowerCase().trim()
    if (!word) continue
    const inDish = dish.ingredients.some((ing) => ing.toLowerCase().includes(word))
    if (!inDish) continue
    // Solo modifiche dichiarate dal ristorante
    const mod = dish.modifications.find((m) => m.toLowerCase().startsWith('senza') && m.toLowerCase().includes(word))
    if (mod) autoMods.push(mod)
    else return { ok: false, reason: `Contiene ${item}`, kind: 'avoid' }
  }
  return { ok: true, autoMods }
}

const RULES = [
  { re: /legger|light|poche calorie|non troppo pesante/, tag: 'leggero', label: 'leggero' },
  { re: /latticin|lattosio|senza latte|formagg/, allergen: 'latte', label: 'senza latticini' },
  { re: /vegan/, tag: 'vegano', label: 'vegano' },
  { re: /vegetarian/, tag: 'vegetariano', label: 'vegetariano' },
  { re: /glutine|celiac/, allergen: 'glutine', label: 'senza glutine' },
  { re: /protein|palestra|sostanzios/, tag: 'proteico', label: 'proteico' },
  { re: /pesce|mare/, protein: 'pesce', label: 'di pesce' },
  { re: /carne/, protein: 'carne', label: 'di carne' },
  { re: /econom|risparm|spendere poco/, cheap: true, label: 'economico' },
]

export function parseMessage(text) {
  const t = text.toLowerCase()
  const q = { tags: [], allergens: [], protein: null, cheap: false, surprise: /sorprend|sorpresa|a caso|scegli tu/.test(t), labels: [] }
  for (const r of RULES) {
    if (!r.re.test(t)) continue
    if (r.tag) q.tags.push(r.tag)
    if (r.allergen) q.allergens.push(r.allergen)
    if (r.protein) q.protein = r.protein
    if (r.cheap) q.cheap = true
    q.labels.push(r.label)
  }
  return q
}

const listIt = (arr) => (arr.length > 1 ? arr.slice(0, -1).join(', ') + ' e ' + arr.at(-1) : arr[0] || '')

export function recommend(message, { dishes, profile, consent, budget, turn = 0 }) {
  const q = parseMessage(message)
  const blocked = blockedAllergens(profile, consent)

  const profileOk = []
  let excludedProfile = 0
  for (const d of dishes) {
    const c = checkDish(d, profile, consent)
    if (c.ok) profileOk.push({ dish: d, mods: c.autoMods })
    else excludedProfile++
  }
  const matches = profileOk.filter(({ dish }) => {
    if (q.tags.some((t) => !dish.tags.includes(t))) return false
    if (q.allergens.some((a) => dish.allergens.includes(a))) return false
    if (q.protein && dish.protein !== q.protein) return false
    if (dish.price > budget) return false
    return true
  })
  const excludedRequest = profileOk.length - matches.length

  const score = ({ dish }) => {
    let s = 0
    if (consent) for (const t of profile.tastes) if (dish.tags.includes(t) || (t === 'pesce' && dish.protein === 'pesce')) s += 2
    if (dish.tags.includes('bilanciato')) s += 0.5
    if (q.cheap) s += (20 - dish.price) / 2
    s += (dish.id.charCodeAt(2) % 7) / 10 // ordine stabile tra pari merito
    if (q.surprise) s += ((dish.id.charCodeAt(0) * 31 + dish.id.charCodeAt(2) * 17 + turn * 13) % 11) / 2
    return s
  }
  const sorted = [...matches].sort((a, b) => score(b) - score(a))
  const picks = []
  for (const m of sorted) {
    if (picks.length === 2) break
    if (picks.length === 1 && m.dish.restaurantId === picks[0].dish.restaurantId && sorted.some((x) => x.dish.restaurantId !== picks[0].dish.restaurantId))
      continue
    picks.push(m)
  }

  // Testo della risposta (template)
  const parts = []
  if (!picks.length) {
    parts.push(
      `Stasera non trovo piatti ${q.labels.length ? listIt(q.labels) : ''} compatibili con il tuo profilo e con il budget. Prova a chiedermi qualcosa di diverso, oppure guarda l'elenco qui sotto.`,
    )
  } else {
    const intro = q.surprise
      ? `Ecco la mia sorpresa${q.labels.length ? ' ' + listIt(q.labels) : ''} per stasera`
      : q.labels.length
        ? `Qualcosa di ${listIt(q.labels)}: ecco cosa ti consiglio`
        : 'Ecco cosa ti consiglio stasera'
    const names = picks.map((p) => `${p.dish.name} di ${restaurantById[p.dish.restaurantId].name}`)
    parts.push(`${intro}: ${listIt(names)}.`)
    const why = []
    if (consent && blocked.length) why.push(`ho escluso i piatti con ${listIt(blocked)}`)
    if (consent && profile.diet !== 'onnivora') why.push(`ho tenuto solo piatti adatti a una dieta ${profile.diet}`)
    if (why.length) parts.push(`Come da tuo profilo My Diet, ${listIt(why)}.`)
    const withMods = picks.filter((p) => p.mods.length)
    for (const p of withMods)
      parts.push(`Su "${p.dish.name}" ho già selezionato «${p.mods.join(', ')}», modifica accettata dal ristorante.`)
    const both = picks.reduce((s, p) => s + p.dish.price, 0)
    if (picks.length === 2 && both <= budget)
      parts.push(`Se hai fame puoi prenderli entrambi: ${fmtEur(both)}, restano ${fmtEur(budget - both)} di budget.`)
  }
  if (!consent) parts.push('Attiva My Diet per consigli che tengano conto di allergie e intolleranze.')

  return {
    text: parts.join(' '),
    picks,
    query: q,
    stats: { excludedProfile, excludedRequest, considered: dishes.length },
  }
}

export const SUGGESTIONS = ['Qualcosa di leggero, niente latticini', 'Stasera vegano', 'Sorprendimi, ma senza glutine']

// Testo opzionale da modello linguistico (solo in sviluppo locale con chiave API).
let llmStatus = null
export async function llmAvailable() {
  if (!__LLM_ENDPOINT__) return false
  if (llmStatus !== null) return llmStatus
  try {
    const r = await fetch('/api/companion/status')
    llmStatus = r.ok ? Boolean((await r.json()).enabled) : false
  } catch {
    llmStatus = false
  }
  return llmStatus
}

export async function llmText(message, result, { profile, consent, budget }) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8000)
  try {
    const r = await fetch('/api/companion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        messaggio_utente: message,
        budget_euro: budget,
        allergeni_esclusi: blockedAllergens(profile, consent),
        dieta: consent ? profile.diet : 'non indicata',
        piatti_consigliati: result.picks.map((p) => ({
          nome: p.dish.name,
          ristorante: restaurantById[p.dish.restaurantId].name,
          prezzo_euro: p.dish.price,
          kcal_indicative: p.dish.kcal,
          tag: p.dish.tags,
          modifiche_gia_selezionate: p.mods,
        })),
      }),
    })
    if (!r.ok) return null
    const { text } = await r.json()
    return text || null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
