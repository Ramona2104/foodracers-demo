/**
 * Funzione serverless (Vercel) per segnare come CONFERMATA una donazione.
 *
 * Il Distretto (o il gateway della pagina donazioni Rotary) chiama:
 *   POST /api/confirm-donation
 *   Header: x-webhook-secret: <DONATION_WEBHOOK_SECRET>
 *   Body JSON: { "ref": "<id intento>", "amount": 10 }      // una donazione
 *         oppure [{ "ref": "...", "amount": 10 }, ...]       // import da CSV già convertito
 *
 * Variabili d'ambiente SOLO lato server (Vercel → Settings → Environment Variables):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DONATION_WEBHOOK_SECRET
 * La service_role non deve MAI finire nel codice del browser.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Segna l'intento `ref` come donazione confermata di `amount` euro.
 * Chiama la funzione SQL public.confirm_donation (eseguibile solo con service_role).
 * @returns {Promise<boolean>} true se confermata ora, false se già confermata o ref inesistente
 */
export async function confirmDonation(ref, amount) {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY mancanti')
  if (!UUID_RE.test(String(ref))) throw new Error(`ref non valido: ${ref}`)
  const value = Number(amount)
  if (!Number.isFinite(value) || value <= 0 || value > 100000) throw new Error(`importo non valido: ${amount}`)

  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/confirm_donation`, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_ref: ref, p_amount_eur: value }),
  })
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`)
  return (await res.json()) === true
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Usa POST' })
  }
  const secret = process.env.DONATION_WEBHOOK_SECRET
  if (!secret || !safeEqual(req.headers['x-webhook-secret'], secret)) {
    return res.status(401).json({ error: 'Non autorizzato' })
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body
  const items = Array.isArray(body) ? body : [body]
  if (!items.length || items.length > 1000 || items.some((i) => !i || !i.ref)) {
    return res.status(400).json({ error: 'Body atteso: { ref, amount } oppure un array (max 1000)' })
  }

  const results = []
  for (const { ref, amount } of items) {
    try {
      results.push({ ref, confirmed: await confirmDonation(ref, amount) })
    } catch (e) {
      results.push({ ref, error: e.message })
    }
  }
  return res.status(200).json({ results })
}
