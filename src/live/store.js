/**
 * Store della classifica live.
 *
 * Modalità:
 *  - 'connecting' → avvio, in attesa di Supabase
 *  - 'live'       → Supabase Realtime: ogni INSERT su `donations` arriva a tutti i dispositivi
 *  - 'demo'       → chiavi mancanti, ?demo=1 o connessione caduta: donazioni simulate ogni 4–8 s
 *
 * L'interfaccia per React è useLiveStore() + onDonation(listener).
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
  }))
}

// In demo il feed parte con qualche donazione recente illustrativa (già inclusa nei totali iniziali)
function demoSeedRecent() {
  const now = Date.now()
  return [
    { slug: 'bocconi', amountEur: 2, ago: 9 },
    { slug: 'iulm', amountEur: 5, ago: 23 },
    { slug: 'polimi', amountEur: 1, ago: 41 },
    { slug: 'statale', amountEur: 10, ago: 66 },
    { slug: 'cattolica', amountEur: 2, ago: 95 },
  ].map((d, i) => ({ id: `seed-${i}`, slug: d.slug, amountEur: d.amountEur, createdAt: now - d.ago * 1000, source: 'sim' }))
}

const START_IN_DEMO = PARAMS.demo || !HAS_KEYS

let state = {
  mode: START_IN_DEMO ? 'demo' : 'connecting',
  modeReason: PARAMS.demo ? 'Modalità demo forzata (?demo=1)' : !HAS_KEYS ? 'Chiavi Supabase mancanti: dati simulati' : '',
  universities: seedUniversities(),
  recent: START_IN_DEMO ? demoSeedRecent() : [], // [{ id, slug, amountEur, createdAt, source }]
  simPaused: false,
}

const listeners = new Set()
const donationListeners = new Set()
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

/** Ascolta ogni nuova donazione (per toast, lampeggi, aria-live). */
export function onDonation(listener) {
  donationListeners.add(listener)
  return () => donationListeners.delete(listener)
}

// ---------------------------------------------------------------------------
// Applicazione di una donazione allo stato locale (deduplicata per id)
// ---------------------------------------------------------------------------

function applyDonation({ id, slug, amountEur, createdAt, source }) {
  if (seenIds.has(id)) return false
  seenIds.add(id)
  if (seenIds.size > 500) seenIds.delete(seenIds.values().next().value)

  const prevLeader = leaderSlug(state.universities)
  const universities = state.universities.map((u) =>
    u.slug === slug ? { ...u, donatedEur: u.donatedEur + amountEur } : u,
  )
  const event = { id, slug, amountEur, createdAt, source }
  const recent = [event, ...state.recent].slice(0, CONFIG.feedSize)
  setState({ universities, recent })
  const newLeader = leaderSlug(universities)
  donationListeners.forEach((l) => l({ ...event, leaderChanged: prevLeader !== newLeader, leader: newLeader }))
  return true
}

function revertDonation({ id, slug, amountEur }) {
  setState({
    universities: state.universities.map((u) => (u.slug === slug ? { ...u, donatedEur: u.donatedEur - amountEur } : u)),
    recent: state.recent.filter((r) => r.id !== id),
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

function randomSimDonation() {
  // Atenei più grandi ricevono donazioni più spesso (peso ∝ √studenti)
  const unis = state.universities
  const weights = unis.map((u) => Math.sqrt(u.students))
  let r = Math.random() * weights.reduce((a, b) => a + b, 0)
  let pick = unis[0]
  for (let i = 0; i < unis.length; i++) {
    r -= weights[i]
    if (r <= 0) { pick = unis[i]; break }
  }
  const pool = CONFIG.demo.amountPool
  const amountEur = pool[Math.floor(Math.random() * pool.length)]
  applyDonation({ id: uuid(), slug: pick.slug, amountEur, createdAt: Date.now(), source: 'sim' })
}

function scheduleSim() {
  clearTimeout(simTimer)
  const { minDelayMs, maxDelayMs } = CONFIG.demo
  simTimer = setTimeout(() => {
    if (state.mode === 'demo' && !state.simPaused && !document.hidden) randomSimDonation()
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

async function loadTotals() {
  const sb = await getClient()
  const [totals, recent] = await withTimeout(
    Promise.all([
      sb.from('university_totals').select('id, slug, name, students, goal_eur, logo_url, donated_eur, sort_order').order('sort_order'),
      sb.from('donations').select('id, university_id, amount_eur, created_at').order('created_at', { ascending: false }).limit(CONFIG.feedSize),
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
      logo: r.logo_url ?? cfg.logo ?? null,
      donatedEur: r.donated_eur,
    }
  })
  const recentEvents = recent.data
    .filter((d) => slugByDbId.has(d.university_id))
    .map((d) => ({ id: d.id, slug: slugByDbId.get(d.university_id), amountEur: d.amount_eur, createdAt: Date.parse(d.created_at), source: 'remote' }))
  recentEvents.forEach((e) => seenIds.add(e.id))
  setState({ universities, recent: recentEvents })
}

function onInsert(payload) {
  const d = payload.new
  const slug = slugByDbId.get(d.university_id)
  if (!slug) return
  applyDonation({ id: d.id, slug, amountEur: d.amount_eur, createdAt: Date.parse(d.created_at) || Date.now(), source: 'remote' })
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
  const ch = sb.channel('una-vinta-donations')
  channel = ch
  ch
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'donations' }, onInsert)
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
// API pubblica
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

const RATE_KEY = 'unavinta:lastDonationAt'

/** Secondi da aspettare prima di poter donare di nuovo (anti-spam lato client). */
export function rateLimitRemaining() {
  try {
    const last = Number(localStorage.getItem(RATE_KEY) || 0)
    const left = CONFIG.rateLimitSeconds * 1000 - (Date.now() - last)
    return left > 0 ? Math.ceil(left / 1000) : 0
  } catch {
    return 0
  }
}

/**
 * Registra una donazione.
 * In live la scrive su Supabase (e la mostra subito: l'evento Realtime con lo stesso id viene ignorato).
 * Altrimenti la applica solo in locale.
 * @returns {Promise<{ saved: 'live' | 'local' }>}
 */
export async function donate(slug, amountEur, { bypassRateLimit = false, source = 'self' } = {}) {
  if (!bypassRateLimit) {
    const wait = rateLimitRemaining()
    if (wait > 0) {
      const e = new Error('rate-limited')
      e.wait = wait
      throw e
    }
    try { localStorage.setItem(RATE_KEY, String(Date.now())) } catch { /* ignore */ }
  }

  const id = uuid()
  const event = { id, slug, amountEur, createdAt: Date.now(), source }
  const dbId = dbIdBySlug.get(slug)

  if (HAS_KEYS && !PARAMS.demo && client && dbId != null) {
    applyDonation(event) // ottimistico: la barra sale subito
    try {
      const { error } = await withTimeout(
        client.from('donations').insert({ id, university_id: dbId, amount_eur: amountEur }),
        8000,
        'inserimento',
      )
      if (error) throw error
      return { saved: 'live' }
    } catch (err) {
      console.warn('[Una Vinta] Inserimento non riuscito, resta solo in locale:', err?.message || err)
      if (state.mode === 'live') {
        revertDonation(event)
        throw err
      }
      return { saved: 'local' }
    }
  }

  applyDonation(event)
  return { saved: 'local' }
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
