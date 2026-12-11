// Genera le immagini 16:9 per le slide in screenshots/.
// Prima avvia l'app (`npm run dev`), poi in un altro terminale: `npm run screenshots`
// Facoltativo: URL diverso come argomento, es. `node scripts/screenshots.mjs http://localhost:4173`
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'

// Playwright non è tra le dipendenze del progetto: se manca, `npm i -D playwright && npx playwright install chromium`
let chromium
try {
  ;({ chromium } = createRequire(import.meta.url)('playwright'))
} catch {
  console.error('Playwright non trovato. Installa con: npm i -D playwright && npx playwright install chromium')
  process.exit(1)
}

const url = process.argv[2] || 'http://localhost:5173'
const out = 'screenshots'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const shot = async (name) => {
  await page.waitForTimeout(450)
  await page.screenshot({ path: `${out}/${name}.png` })
  console.log('✓', name)
}
const phone = page.locator('#phone-scroll')

// Ora reale del computer fissata a un orario di pranzo: la demo parte comunque alle 17:45 (modalità presentazione)
await page.clock.install({ time: new Date('2026-12-11T13:00:00+01:00') })
await page.goto(url + '/#dipendente')
await page.waitForLoadState('networkidle')

// 7. Promemoria serale: alle 17:30 il companion scrive a Giulia
await page.locator('#reminder-banner').waitFor()
await shot('07-promemoria-notifica')
await page.getByRole('button', { name: 'Chiudi la notifica' }).click()

// 5. Consenso My Diet (GDPR art. 9)
await page.getByRole('button', { name: 'My Diet', exact: true }).last().click()
await page.getByText('Acconsento esplicitamente').click()
await shot('05-consenso-my-diet')

// Profilo e companion
await page.getByRole('button', { name: 'Acconsento e continua' }).click()
await page.getByRole('button', { name: /Salva e chiedi al companion/ }).click()
await page.waitForTimeout(700)
await phone.evaluate((el) => (el.scrollTop = el.querySelector('#companion').offsetTop - 8))
await shot('08-promemoria-companion')
await page.getByRole('button', { name: 'Qualcosa di leggero, niente latticini' }).click()
await page.waitForTimeout(1200)
await phone.evaluate((el) => {
  const mine = [...el.querySelectorAll('#companion .justify-self-end')].at(-1)
  el.scrollTop = mine.offsetTop - 12
})
await page.locator('aside button').nth(1).hover()
await shot('01-companion')

// 2. Elenco piatti filtrato
await phone.evaluate((el) => {
  const h = [...el.querySelectorAll('h2')].find((x) => x.textContent.includes('Di turno'))
  el.scrollTop = h.offsetTop - 8
})
await page.getByRole('button', { name: 'leggero', exact: true }).click()
await shot('02-elenco-piatti')

// Ordine: dal consiglio del companion
await phone.evaluate((el) => (el.scrollTop = 0))
await page.locator('#companion').getByRole('button', { name: 'Ordina per le 20:30' }).first().click()
await page.getByRole('button', { name: /Aggiungi all.ordine/ }).click()
await page.getByRole('button', { name: /vai all.ordine/ }).click()
await page.locator('#phone-scroll').getByRole('button', { name: 'Ordina per le 20:30' }).click()
// Salto d'orario dal menu discreto dell'orologio
await page.locator('#clock-button').click()
await page.locator('#clock-menu').getByRole('menuitem', { name: /^19:30/ }).click()
await shot('06-ordine-confermato')

// 3. Vista Ristorante
await page.getByRole('button', { name: 'Ristorante', exact: true }).click()
await shot('03-vista-ristorante')
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
await shot('03b-ristorante-mese-e-richieste')
await page.evaluate(() => window.scrollTo(0, 0))

// 4. Vista Azienda
await page.getByRole('button', { name: 'Azienda', exact: true }).click()
await shot('04-vista-azienda')
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
await shot('04b-azienda-regole-e-fattura')

await browser.close()
if (errors.length) {
  console.error('Errori nella pagina:\n' + errors.join('\n'))
  process.exit(1)
}
