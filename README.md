# Una Vinta – Chiudiamo la partita

Prototipo della landing page per il contest **IULM × Rotary Distretto 2041** (PolioPlus / End Polio Now).
La landing **raccoglie la scelta prima** (ateneo, importo, email facoltativa) e poi **apre la pagina donazioni ufficiale del Rotary** in una nuova scheda. La classifica tra le università di Milano si aggiorna **in tempo reale** su tutti i dispositivi (Supabase Realtime).

- Vite + React, mobile-first (390×844), pronto per Vercel
- Tutti i testi e i numeri in un unico file: [`src/config.js`](src/config.js); dati sulla polio in [`src/data/polio.ts`](src/data/polio.ts)
- Schema database, view e sicurezza: [`supabase/schema.sql`](supabase/schema.sql)
- Screenshot per il deck: [`docs/screenshots/`](docs/screenshots)

---

## 1. Avvio in locale

```bash
npm install
```

```bash
npm run dev
```

Apri l'indirizzo che compare (es. `http://localhost:5173`). **Senza chiavi Supabase la pagina parte in modalità Demo**: attività simulata ogni 4–8 secondi, indicatore «Demo» al posto di «LIVE». Senza `NEXT_PUBLIC_DONATION_URL` il bottone apre la pagina segnaposto `/donazione-simulata.html`.

### Ordine delle sezioni e ancore per gli annunci

| Sezione | Ancora | Annuncio |
|---|---|---|
| Hero con striscia live del derby | `#top` | QR |
| A che punto siamo | **`#polio`** | «Scopri di più» |
| Derby tra atenei | `#classifica` | |
| La tua lista · Braccialetto | | |
| Donazione + ringraziamento | **`#dona`** | «Dona ora» |
| Rotary e Rotaract · Una Vinta Lab | **`#lab`** (anche **`/lab`**) | «Entra in squadra» |

Ogni ancora funziona anche arrivando da un link esterno (es. `https://…/?utm_source=ig#dona`): la pagina salta alla sezione dopo il caricamento e si riallinea se le immagini spostano il layout. `/lab?utm_source=…` diventa `/?utm_source=…#lab` mantenendo gli UTM (script in `index.html` + rewrite in `vercel.json`).

### Parametri URL

| Parametro | Effetto |
|---|---|
| `?ateneo=iulm` | Evidenzia «Il tuo ateneo» e lo preseleziona nella donazione. Valori: `iulm`, `bocconi`, `cattolica`, `polimi`, `statale`, `bicocca`, `sanraffaele` (accettati anche `politecnico`, `unimi`, `unimib`, `unisr`, `unicatt`). |
| `?demo=1` | Forza la modalità Demo: niente scritture nel database, attività simulata. |
| `?admin=1` | Pannello per la presentazione: aggiungi un intento di donazione o un tifoso, pausa della simulazione, azzera i dati demo. |
| `?utm_source=…&utm_campaign=…` | Registrati in `qr_landing` e salvati nell'intento di donazione. |

---

## 2. Flusso di donazione (`#dona`)

1. **Per chi giochi?** (obbligatorio): un tocco sull'ateneo. Senza ateneo il bottone è disattivato.
2. **Importo**: 5 / 10 / 20 € / Altro (1–1000 €), con il valore moltiplicato in diretta (10 € → 30 €).
3. **Email facoltativa** con spunta **non** pre-selezionata. Senza spunta l'email **non viene salvata**.
4. **«Dona e chiudiamo la partita»**:
   - salva l'intento in `donation_intents` (ateneo, importo, email solo con opt-in, UTM);
   - apre in una nuova scheda `NEXT_PUBLIC_DONATION_URL?ref=<id intento>`;
   - mostra «La tua parte è in campo» con la card «La mia parte l'ho fatta.» (PNG 1080×1920 con l'ateneo), link al derby e a `#lab`. Se il browser blocca la scheda, c'è il link «Apri la pagina donazioni».
5. **«Non ora? Gioca lo stesso»**: ateneo + email + consenso (obbligatori) → tabella `supporters`. Conta nel derby come **tifosi**, separati dagli euro.

### Derby: stima e donazioni confermate

Nel prototipo il derby conta gli **intenti** ed è marcato «stima». In produzione deve contare solo le donazioni **confermate dal Distretto**:

- ogni intento ha `confirmed` (false) e il suo `id` è il `ref` passato alla pagina Rotary;
- il Distretto conferma con `confirmDonation(ref, importo)` in [`api/confirm-donation.js`](api/confirm-donation.js): via **webhook** (`POST /api/confirm-donation`, header `x-webhook-secret`, body `{ ref, amount }` o un array) oppure con **import CSV** (`node scripts/import-confermate.mjs file.csv`, colonne `ref,amount`);
- per far contare solo le confermate: in `src/config.js` metti `derbySource: 'confermate'`.

---

## 3. Collegare Supabase

1. Crea un progetto gratuito su [supabase.com](https://supabase.com) (regione Europa, es. Frankfurt).
2. **SQL Editor → New query** → incolla tutto [`supabase/schema.sql`](supabase/schema.sql) → **Run**. Si può rieseguire; aggiorna anche un database creato con la versione precedente.
3. **Project Settings → API**: copia *Project URL* e la chiave pubblica **anon** / **publishable**. ⚠️ Mai la `service_role` nel browser.
4. Copia `.env.example` in `.env`:

   ```
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=la-tua-chiave-anon-o-publishable
   NEXT_PUBLIC_DONATION_URL=https://indirizzo-della-pagina-donazioni-rotary
   ```

5. Riavvia `npm run dev`: l'indicatore diventa **● LIVE**.

### Tabelle

| Tabella | Contenuto | Dal browser |
|---|---|---|
| `universities` | atenei, obiettivi, dati iniziali illustrativi | lettura |
| `donation_intents` | ateneo, importo, email (solo con opt-in), UTM, `confirmed` | **solo inserimento** |
| `supporters` | tifosi: ateneo, email, consenso | **solo inserimento** |
| `lab_signups` | nome, email, ateneo, battaglia proposta, consenso privacy | **solo inserimento** |
| `derby_events` | solo ateneo, tipo, importo, ora (nessun dato personale), alimentata da trigger | lettura + Realtime |
| `university_totals`, `milano_totals` | view aggregate per il derby | lettura |

### Privacy e sicurezza (RLS)

- Consenso esplicito e separato in ogni modulo; **nessuna email salvata senza opt-in** nel flusso dona (anche il database lo impone: `email_solo_con_optin`).
- Dal client si può **solo inserire**: email e nomi non sono mai leggibili con la chiave pubblica; il derby legge solo `derby_events` e le view aggregate per ateneo.
- Importo 1–1000 €, `confirmed` e `created_at` non impostabili dal client, email doppia tra i tifosi rifiutata.
- `confirm_donation()` è eseguibile solo con la `service_role` (server).
- Informativa segnaposto: [`public/privacy.html`](public/privacy.html), titolare «Rotary Distretto 2041 (da confermare)».
- Limite anti-spam lato client: un'azione ogni 5 secondi per dispositivo. Gli eventi KPI non contengono email né nomi.

Verificato su Postgres 16 con i ruoli di Supabase simulati: tutte le scritture e letture vietate vengono rifiutate, la conferma funziona una sola volta per `ref`.

Per azzerare: SQL Editor → `truncate table public.derby_events, public.donation_intents, public.supporters;`

### Se la connessione cade

La pagina **continua a funzionare** in modalità Demo, riprova da sola e torna «LIVE» appena il database risponde. Ogni 30 secondi si riallinea ai totali.

---

## 4. Pubblicare su Vercel

1. [vercel.com](https://vercel.com) → **Add New → Project** → importa il repository (framework **Vite**, output `dist`).
2. **Environment Variables**:
   - per il browser: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_DONATION_URL`;
   - **solo server** (per `api/confirm-donation.js`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DONATION_WEBHOOK_SECRET`. Non hanno prefisso pubblico, quindi non finiscono nel codice della pagina.
3. **Deploy**. Link per gli annunci: `…/#polio`, `…/#dona`, `…/lab`; QR per ateneo: `…/?ateneo=iulm&utm_source=qr`.

---

## 5. Struttura

```
src/config.js                testi, numeri, atenei, ancore, URL (file da modificare)
src/data/polio.ts            dati sulla polio con fonti e data di verifica
src/live/store.js            derby live (Supabase Realtime), fallback Demo, intenti, tifosi, Lab, anti-spam
src/components/PolioStatus   sezione «A che punto siamo» (#polio)
src/components/Donate        flusso di donazione e «Gioca lo stesso» (#dona)
src/components/Sections      braccialetto, Rotary e Rotaract / Una Vinta Lab (#lab), footer
api/confirm-donation.js      confirmDonation(ref, amount) + webhook (Vercel)
scripts/import-confermate.mjs import CSV delle donazioni confermate
supabase/schema.sql          tabelle, trigger, view, RLS, realtime, dati iniziali
public/logos/                loghi (vedi LEGGIMI.txt)
```

**Loghi**: copia i file in `public/logos/` con i nomi indicati in [`public/logos/LEGGIMI.txt`](public/logos/LEGGIMI.txt) e la pagina li usa da sola. Con `rotary-distretto-2041.png` e `end-polio-now.png` sparisce il riquadro segnaposto dell'header; `rotaract.png` sostituisce il segnaposto nella sezione Lab. Quando la partnership Rotaract è confermata: `lab.rotaractConfirmed = true` in `src/config.js`.

### Dati sulla polio (verificati a dicembre 2026)

In [`src/data/polio.ts`](src/data/polio.ts), con le fonti in fondo alla sezione:
- 1985 PolioPlus; 1988 nasce la GPEI, quando i casi erano circa **350.000 l'anno in oltre 125 Paesi** (il dato è del 1988, non del 1985);
- **−99,9%** dei casi **dal 1988**; Paesi endemici: Pakistan e Afghanistan; 52 casi di polio selvaggia nel 2025;
- raddoppio Gates Foundation **2 per 1 fino a 50 mln $ l'anno**, rinnovato nel 2025.

Fonti: [polioeradication.org](https://polioeradication.org), [endpolio.org](https://www.endpolio.org), [OMS](https://www.who.int/news-room/fact-sheets/detail/poliomyelitis).

### Eventi KPI (console del browser)

`qr_landing` · `list_generated` · `donation_started` · `donation_completed` (intento salvato e utente inviato alla pagina Rotary, `confirmed: false`) · `card_downloaded` · `card_shared` · `supporter_signup` · `vote_cast` · `lab_signup`. Anche in `window.__unaVintaEvents`.

### Accessibilità

Controlli nativi (radio, checkbox, select), label su tutti i campi, contrasti AA, target ≥ 44 px, `aria-live` su classifica e moltiplicatore, focus sul titolo del ringraziamento, `prefers-reduced-motion` rispettato (timeline, conteggi e scorrimento senza animazioni).

---

## 6. Screenshot (`docs/screenshots/`)

Mobile 390×844 @2x (`m-…`) e desktop 1440×900 (`d-…`), in modalità Demo con dati illustrativi:
`m-01-hero` · `m-02-polio` · `m-03-dona` · `m-04-grazie` · `m-05-tifoso` · `m-06-lab` · `d-hero` · `d-polio` · `d-dona` · `d-lab` · `02-classifica-aggiornamento-toast` · `03-agente-lista-generata`.

---

## 7. Da collegare per la versione reale

- **Pagina donazioni Rotary**: URL in `NEXT_PUBLIC_DONATION_URL`; il Distretto deve poter ricevere il parametro `ref` e restituirlo con la conferma (webhook o export CSV).
- **Conferma donazioni**: configurare webhook o import CSV con `api/confirm-donation.js`, poi `derbySource: 'confermate'`.
- **Privacy / GDPR**: informativa definitiva e titolare confermato, conservazione, DPA con Supabase e Vercel, registro dei trattamenti, procedura per la revoca del consenso.
- **Chi gestisce i dati**: un referente del Distretto proprietario del progetto Supabase e delle chiavi.
- **Loghi ufficiali** Rotary Distretto 2041, End Polio Now e Rotaract (con autorizzazione all'uso), loghi degli atenei.
- **Partnership Rotaract** da confermare (poi togliere la nota di stato).
- **Dominio rotary2041.it** e **Google Ad Grants**: pubblicare come sezione del sito del Distretto, conversioni collegate a GA4 al posto di `track()`.
- **Anti-abuso lato server** (limite per IP o captcha invisibile) per intenti e tifosi.
- **Contenuti da far validare**: studenti e obiettivi per ateneo, costo per dose (0,60 €), dati sulla polio (da riverificare prima del lancio), uso del marchio End Polio Now.
- **Braccialetto**: si ritira al totem mostrando la ricevuta della donazione.
