// Endpoint opzionale del companion IA, attivo solo con `npm run dev`.
// Se ANTHROPIC_API_KEY è impostata (variabile d'ambiente o file .env), il testo della
// risposta viene scritto da un modello linguistico. Il modello riceve SOLO i piatti
// già scelti dal motore locale tra quelli di stasera, già filtrati per allergeni e dieta:
// non può proporre altri piatti né altre modifiche. Se qualcosa va storto, il client
// usa la risposta simulata.
import Anthropic from '@anthropic-ai/sdk'

const SYSTEM = `Sei il companion di "Foodracers for Business", servizio di cene in ufficio.
Rispondi in italiano, in 2-3 frasi brevi e calde, dando del tu.
Puoi nominare SOLO i piatti presenti nell'elenco "piatti_consigliati" che ricevi, con le sole modifiche indicate lì.
Non inventare piatti, ingredienti, modifiche, prezzi o calorie. Non dare consigli medici.
Se l'elenco è vuoto, dillo con gentilezza e suggerisci di cambiare richiesta.`

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (c) => (data += c))
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'))
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

export function companionApi(apiKey) {
  const client = apiKey ? new Anthropic({ apiKey }) : null
  return {
    name: 'companion-api',
    configureServer(server) {
      server.middlewares.use('/api/companion/status', (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ enabled: Boolean(client) }))
      })
      server.middlewares.use('/api/companion', async (req, res, next) => {
        if (req.method !== 'POST') return next()
        res.setHeader('Content-Type', 'application/json')
        if (!client) {
          res.statusCode = 503
          return res.end(JSON.stringify({ error: 'nessuna chiave API' }))
        }
        try {
          const body = await readBody(req)
          const response = await client.beta.messages.create({
            model: 'claude-opus-5-5',
            max_tokens: 1024,
            output_config: { effort: 'low' },
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            system: SYSTEM,
            messages: [{ role: 'user', content: JSON.stringify(body) }],
          })
          if (response.stop_reason === 'refusal') throw new Error('refusal')
          const text = response.content
            .filter((b) => b.type === 'text')
            .map((b) => b.text)
            .join('')
            .trim()
          if (!text) throw new Error('risposta vuota')
          res.end(JSON.stringify({ text }))
        } catch (err) {
          if (err instanceof Anthropic.AuthenticationError) console.warn('[companion] chiave API non valida')
          else if (err instanceof Anthropic.RateLimitError) console.warn('[companion] limite di richieste raggiunto')
          else if (err instanceof Anthropic.APIError) console.warn(`[companion] errore API ${err.status}`)
          else console.warn('[companion]', err.message)
          res.statusCode = 502
          res.end(JSON.stringify({ error: 'fallback' }))
        }
      })
    },
  }
}
