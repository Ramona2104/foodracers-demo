/**
 * Store del derby live tra gli atenei.
 *
 * Modalità:
 *  - 'connecting' → avvio, in attesa di Supabase
 *  - 'live'       → Supabase Realtime: ogni nuovo evento in `derby_events` arriva a tutti i dispositivi
 *  - 'demo'       → chiavi mancanti, ?demo=1 o connessione caduta: eventi simulati ogni 4–8 s
 *
 * Eventi del derby (nessun dato personale):
 *  - 'intent'    → intento di donazione (conta come STIMA)
 *  - 'supporter' → nuovo tifoso (conta a parte, non in euro)
 *  - 'confirmed' → donazione confermata dal Distretto (conta se CONFIG.derbySource = 'confermate')
 *
 * API per React: useLiveStore(), onDerbyEvent(listener).
 * Scritture: recordIntent(), addSupporter(), submitLabSignup().
 */
import { useSyncExternalStore } from 'react'
import { CONFIG } from '../config'
import { PARAMS } from '../lib/params'

const env = import.meta.env
const SUPABASE_URL = env.VITE_SUPABASE_URL
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY
export const HAS_KEYS = Boolean(SUPABASE_URL && SUPABASE_KEY)

const CONNECT_TIMEOUT_MS = 7000
const RETRY_MS = 15000
const RESYNC_MS = 30000
const COUNTED_KIND = CONFIG.derbySource === 'confermate' ? 'confirmed' : 'intent'
const FEED_KINDS = [COUNTED_KIND, 'supporter']

// ---------------------------------------------------------------------------
// Stato
// ---------------------------------------------------------------------------

function seedUniversities() {
  return CONFIG.universities.map((u) => ({
    slug: u.slug,
    name: u.name,
    fullName: u.fullName,
    students: u.students,
    goalEur: u.goalEur,
    logo: u.logo,
    donatedEur: u.seedDonatedEur,
    supporters: u.seedSupporters || 0,
  }))
}

// In demo il feed parte con qualche evento recente illustrativo (già incluso nei totali iniziali)
function demoSeedRecent() {
  const now = Date.now()
  return [
    { slug: 'bocconi', kind: 'intent', amountEur: 10, ago: 9 },
    { slug: 'iulm', kind: 'supporter', amountEur: null, ago: 23 },
    { slug: 'polimi', kind: 'intent', amountEur: 5, ago: 41 },
    { slug: 'statale', kind: 'intent', amountEur: 20, ago: 66 },
    { slug: 'cattolica', kind: 'intent', amountEur: 5, ago: 95 },
  ].map((d, i) => ({ id: `seed-${i}`, slug: d.slug, kind: d.kind, amountEur: d.amountEur, createdAt: now - d.ago * 1000, source: 'sim' }))
}

const START_IN_DEMO = PARAMS.demo || !HAS_KEYS

let state = {
  mode: START_IN_DEMO ? 'demo' : 'connecting',
  modeReason: PARAMS.demo ? 'Modalità demo forzata (?demo=1)' : !HAS_KEYS ? 'Chiavi Supabase mancanti: dati simulati' : '',
  universities: seedUniversities(),
  recent: START_IN_DEMO ? demoSeedRecent() : [], // [{ id, slug, kind, amountEur, createdAt, source }]
  simPaused: false,
}

const listeners = new Set()
const eventListeners = new Set()
const seenIds = new Set()

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function subscribe(l) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useLiveStore() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

export function getLiveState() {
  return state
}

/** Ascolta ogni nuovo evento del derby (toast, lampeggi, aria-live). */
export function onDerbyEvent(listener) {
  eventListeners.add(listener)
  return () => eventListeners.delete(listener)
}

// ---------------------------------------------------------------------------
// Applicazione di un evento allo stato locale (deduplicato per id)
// ---------------------------------------------------------------------------

function applyEvent(ev) {
  if (seenIds.has(ev.id)) return false
  seenIds.add(ev.id)
  if (seenIds.size > 500) seenIds.delete(seenIds.values().next().value)
  if (!FEED_KINDS.includes(ev.kind)) return false // es. 'confirmed' quando il derby conta la stima

  const prevLeader = leaderSlug(state.universities)
  const universities = state.universities.map((u) => {
    if (u.slug !== ev.slug) return u
    if (ev.kind === 'supporter') return { ...u, supporters: u.supporters + 1 }
    return { ...u, donatedEur: u.donatedEur + Number(ev.amountEur || 0) }
  })
  const recent = [ev, ...state.recent].slice(0, CONFIG.feedSize)
  setState({ universities, recent })
  const newLeader = leaderSlug(universities)
  eventListeners.forEach((l) => l({ ...ev, leaderChanged: prevLeader !== newLeader, leader: newLeader }))
  return true
}

function revertEvent(ev) {
  seenIds.delete(ev.id)
  setState({
    universities: state.universities.map((u) => {
      if (u.slug !== ev.slug) return u
      if (ev.kind === 'supporter') return { ...u, supporters: u.supporters - 1 }
      return { ...u, donatedEur: u.donatedEur - Number(ev.amountEur || 0) }
    }),
    recent: state.recent.filter((r) => r.id !== ev.id),
  })
}

export function pctOf(u) {
  return (u.donatedEur * CONFIG.match.multiplier * 100) / u.goalEur
}

export function rankUniversities(list) {
  return [...list].sort((a, b) => pctOf(b) - pctOf(a) || a.name.localeCompare(b.name))
}

function leaderSlug(list) {
  return rankUniversities(list)[0]?.slug
}

// ---------------------------------------------------------------------------
// UUID che funziona anche in contesti non sicuri (telefono via http://IP-LAN)
// ---------------------------------------------------------------------------

export function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try { return crypto.randomUUID() } catch { /* contesto non sicuro */ }
  }
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// ---------------------------------------------------------------------------
// Simulatore (modalità demo)
// ---------------------------------------------------------------------------

let simTimer = null

function randomSimEvent() {
  // Atenei più grandi ricevono eventi più spesso (peso ∝ √studenti)
  const unis = state.universities
  const weights = unis.map((u) => Math.sqrt(u.students))
  let r = Math.random() * weights.reduce((a, b) => a + b, 0)
  let pick = unis[0]
  for (let i = 0; i < unis.length; i++) {
    r -= weights[i]
    if (r <= 0) { pick = unis[i]; break }
  }
  const isSupporter = Math.random() < CONFIG.demo.supporterShare
  const pool = CONFIG.demo.amountPool
  applyEvent({
    id: uuid(),
    slug: pick.slug,
    kind: isSupporter ? 'supporter' : COUNTED_KIND,
    amountEur: isSupporter ? null : pool[Math.floor(Math.random() * pool.length)],
    createdAt: Date.now(),
    source: 'sim',
  })
}

function scheduleSim() {
  clearTimeout(simTimer)
  const { minDelayMs, maxDelayMs } = CONFIG.demo
  simTimer = setTimeout(() => {
    if (state.mode === 'demo' && !state.simPaused && !document.hidden) randomSimEvent()
    scheduleSim()
  }, minDelayMs + Math.random() * (maxDelayMs - minDelayMs))
}

function startSim() {
  if (!simTimer) scheduleSim()
}

function stopSim() {
  clearTimeout(simTimer)
  simTimer = null
}

function enterDemo(reason) {
  if (state.mode !== 'demo' || state.modeReason !== reason) setState({ mode: 'demo', modeReason: reason })
  startSim()
}

// ---------------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------------

let client = null
let channel = null
let slugByDbId = new Map()
let dbIdBySlug = new Map()
let retryTimer = null
let connectTimer = null
let resyncTimer = null

async function getClient() {
  if (client) return client
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 20 } },
  })
  return client
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`Timeout: ${label}`)), ms)),
  ])
}

/** Prepara il client e la mappa slug → id anche quando si scrive in modalità demo-fallback. */
async function ensureIds() {
  const sb = await getClient()
  if (dbIdBySlug.size) return sb
  const { data, error } = await withTimeout(sb.from('universities').select('id, slug'), CONNECT_TIMEOUT_MS, 'atenei')
  if (error) throw error
  dbIdBySlug = new Map(data.map((r) => [r.slug, r.id]))
  slugByDbId = new Map(data.map((r) => [r.id, r.slug]))
  return sb
}

async function loadTotals() {
  const sb = await getClient()
  const donatedCol = COUNTED_KIND === 'confirmed' ? 'confirmed_donated_eur' : 'estimated_donated_eur'
  const [totals, recent] = await withTimeout(
    Promise.all([
      sb.from('university_totals').select(`id, slug, name, students, goal_eur, logo_url, sort_order, supporters, ${donatedCol}`).order('sort_order'),
      sb.from('derby_events').select('id, university_id, kind, amount_eur, created_at').in('kind', FEED_KINDS)
        .order('created_at', { ascending: false }).limit(CONFIG.feedSize),
    ]),
    CONNECT_TIMEOUT_MS,
    'lettura totali',
  )
  if (totals.error) throw totals.error
  if (recent.error) throw recent.error
  if (!totals.data?.length) throw new Error('Nessun ateneo nel database: hai eseguito supabase/schema.sql?')

  slugByDbId = new Map(totals.data.map((r) => [r.id, r.slug]))
  dbIdBySlug = new Map(totals.data.map((r) => [r.slug, r.id]))
  const bySlug = new Map(CONFIG.universities.map((u) => [u.slug, u]))
  const universities = totals.data.map((r) => {
    const cfg = bySlug.get(r.slug) || {}
    return {
      slug: r.slug,
      name: r.name,
      fullName: cfg.fullName || r.name,
      students: r.students,
      goalEur: r.goal_eur,
      logo: cfg.logo ?? r.logo_url ?? null, // i loghi si gestiscono da src/config.js
      donatedEur: Number(r[donatedCol]),
      supporters: Number(r.supporters),
    }
  })
  const recentEvents = recent.data
    .filter((d) => slugByDbId.has(d.university_id))
    .map((d) => ({
      id: d.id, slug: slugByDbId.get(d.university_id), kind: d.kind,
      amountEur: d.amount_eur == null ? null : Number(d.amount_eur), createdAt: Date.parse(d.created_at), source: 'remote',
    }))
  recentEvents.forEach((e) => seenIds.add(e.id))
  setState({ universities, recent: recentEvents })
}

function onInsert(payload) {
  const d = payload.new
  const slug = slugByDbId.get(d.university_id)
  if (!slug) return
  applyEvent({
    id: d.id, slug, kind: d.kind, amountEur: d.amount_eur == null ? null : Number(d.amount_eur),
    createdAt: Date.parse(d.created_at) || Date.now(), source: 'remote',
  })
}

function scheduleRetry() {
  clearTimeout(retryTimer)
  retryTimer = setTimeout(connectLive, RETRY_MS)
}

async function connectLive() {
  clearTimeout(retryTimer)
  clearTimeout(connectTimer)
  try {
    await loadTotals()
  } catch (err) {
    console.warn('[Una Vinta] Supabase non raggiungibile, passo alla demo:', err?.message || err)
    enterDemo('Connessione al database non riuscita: dati simulati')
    scheduleRetry()
    return
  }

  const sb = await getClient()
  if (channel) {
    const old = channel
    channel = null // gli eventi del canale vecchio (es. CLOSED) vengono ignorati
    await sb.removeChannel(old)
  }

  // Se il canale non si apre in tempo, la pagina resta viva in demo
  connectTimer = setTimeout(() => {
    if (state.mode !== 'live') enterDemo('Realtime non disponibile: dati simulati')
  }, CONNECT_TIMEOUT_MS)

  let wasDown = false
  const ch = sb.channel('una-vinta-derby')
  channel = ch
  ch
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'derby_events' }, onInsert)
    .subscribe((status, err) => {
      if (channel !== ch) return
      if (status === 'SUBSCRIBED') {
        clearTimeout(connectTimer)
        clearTimeout(retryTimer)
        stopSim()
        const reconnecting = wasDown || state.mode === 'demo'
        setState({ mode: 'live', modeReason: 'Collegato a Supabase Realtime' })
        if (reconnecting) loadTotals().catch(() => {}) // riallinea dopo un'interruzione
        wasDown = false
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        if (err) console.warn('[Una Vinta] Realtime:', status, err?.message || err)
        wasDown = true
        enterDemo('Connessione persa: dati simulati finché non torna')
        scheduleRetry()
      }
    })
}

function startResync() {
  clearInterval(resyncTimer)
  resyncTimer = setInterval(() => {
    if (state.mode === 'live' && !document.hidden) loadTotals().catch(() => {})
  }, RESYNC_MS)
}

// ---------------------------------------------------------------------------
// Avvio
// ---------------------------------------------------------------------------

let started = false

export function startLiveStore() {
  if (started) return
  started = true
  if (state.mode === 'demo') {
    startSim()
    return
  }
  connectLive()
  startResync()
  window.addEventListener('offline', () => enterDemo('Dispositivo offline: dati simulati'))
  window.addEventListener('online', () => {
    if (state.mode !== 'live') connectLive()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.mode === 'live') loadTotals().catch(() => {})
  })
}

/** Le scritture vanno al database se ci sono le chiavi e non siamo in ?demo=1. */
const canWrite = () => HAS_KEYS && !PARAMS.demo

// ---------------------------------------------------------------------------
// Anti-spam lato client: un'azione ogni N secondi per dispositivo
// ---------------------------------------------------------------------------

const RATE_KEY = 'unavinta:lastActionAt'

export function rateLimitRemaining() {
  try {
    const last = Number(localStorage.getItem(RATE_KEY) || 0)
    const left = CONFIG.rateLimitSeconds * 1000 - (Date.now() - last)
    return left > 0 ? Math.ceil(left / 1000) : 0
  } catch {
    return 0
  }
}

function takeRateLimit(bypass) {
  if (bypass) return
  const wait = rateLimitRemaining()
  if (wait > 0) {
    const e = new Error('rate-limited')
    e.wait = wait
    throw e
  }
  try { localStorage.setItem(RATE_KEY, String(Date.now())) } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Scritture
// ---------------------------------------------------------------------------

/**
 * Registra un INTENTO di donazione prima del redirect alla pagina Rotary.
 * L'id generato qui è il `ref` passato alla pagina donazioni.
 * GDPR: l'email viene salvata solo se c'è l'opt-in.
 * @returns {Promise<{ id: string, saved: 'live' | 'local' }>}
 */
export async function recordIntent(slug, amountEur, { email = null, optin = false, utmSource = null, utmCampaign = null, source = 'self', bypassRateLimit = false } = {}) {
  takeRateLimit(bypassRateLimit)
  const id = uuid()
  const ev = { id, slug, kind: 'intent', amountEur, createdAt: Date.now(), source }
  const counts = COUNTED_KIND === 'intent'

  if (canWrite()) {
    let applied = false
    try {
      const sb = await ensureIds()
      if (counts) applied = applyEvent(ev) // ottimistico: la barra sale subito
      const { error } = await withTimeout(
        sb.from('donation_intents').insert({
          id,
          university_id: dbIdBySlug.get(slug),
          amount_eur: amountEur,
          email: optin && email ? email.trim() : null,
          optin: Boolean(optin && email),
          utm_source: utmSource ? String(utmSource).slice(0, 100) : null,
          utm_campaign: utmCampaign ? String(utmCampaign).slice(0, 100) : null,
        }),
        8000,
        'salvataggio intento',
      )
      if (error) throw error
      return { id, saved: 'live' }
    } catch (err) {
      console.warn('[Una Vinta] Intento non salvato:', err?.message || err)
      if (state.mode === 'live') {
        if (applied) revertEvent(ev)
        throw err
      }
      // connessione caduta: resta in locale (il ref resta valido per la pagina Rotary)
      if (counts && !applied) applyEvent(ev)
      return { id, saved: 'local' }
    }
  }

  if (counts) applyEvent(ev)
  return { id, saved: 'local' }
}

/**
 * «Non ora? Gioca lo stesso»: registra un tifoso (email + consenso obbligatori).
 * @returns {Promise<{ saved: 'live' | 'local', duplicate?: boolean }>}
 */
export async function addSupporter(slug, email, { source = 'self', bypassRateLimit = false } = {}) {
  takeRateLimit(bypassRateLimit)
  const id = uuid()
  const ev = { id, slug, kind: 'supporter', amountEur: null, createdAt: Date.now(), source }
  if (canWrite()) {
    const sb = await ensureIds()
    const { error } = await withTimeout(
      sb.from('supporters').insert({ id, university_id: dbIdBySlug.get(slug), email: email.trim(), consent: true }),
      8000,
      'salvataggio tifoso',
    )
    if (error) {
      if (error.code === '23505') return { saved: 'live', duplicate: true } // email già in squadra
      throw error
    }
    applyEvent(ev)
    return { saved: 'live' }
  }
  applyEvent(ev)
  return { saved: 'local' }
}

/**
 * Iscrizione alle serate Una Vinta Lab (tabella lab_signups).
 * @returns {Promise<{ saved: 'live' | 'local' }>}
 */
export async function submitLabSignup({ name, email, slug, battle }) {
  takeRateLimit(false)
  if (!canWrite()) return { saved: 'local' }
  const sb = await ensureIds()
  const { error } = await withTimeout(
    sb.from('lab_signups').insert({
      id: uuid(),
      name: name.trim().slice(0, 80),
      email: email.trim(),
      university_id: dbIdBySlug.get(slug),
      battle: battle?.trim() ? battle.trim().slice(0, 300) : null,
      privacy_consent: true,
    }),
    8000,
    'iscrizione Lab',
  )
  if (error) throw error
  return { saved: 'live' }
}

// --- Pannello admin (?admin=1) ------------------------------------------------

export function adminResetDemo() {
  if (state.mode === 'live') return false
  seenIds.clear()
  setState({ universities: seedUniversities(), recent: demoSeedRecent() })
  return true
}

export function adminToggleSim() {
  setState({ simPaused: !state.simPaused })
}

/** Tifoso finto dal pannello admin: in demo solo locale, in live non scrive email inventate. */
export function adminAddSupporterLocal(slug) {
  applyEvent({ id: uuid(), slug, kind: 'supporter', amountEur: null, createdAt: Date.now(), source: 'admin' })
}
