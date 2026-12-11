# Una Vinta – Chiudiamo la partita

Prototipo della landing page per il contest **IULM × Rotary Distretto 2041** (PolioPlus / End Polio Now).
Pagamenti **simulati**, classifica tra le università di Milano **in tempo reale** su tutti i dispositivi (Supabase Realtime).

- Vite + React, mobile-first (390×844), pronto per Vercel
- Tutti i testi e i numeri in un unico file: [`src/config.js`](src/config.js)
- Schema database, view e sicurezza: [`supabase/schema.sql`](supabase/schema.sql)
- Screenshot per il deck: [`docs/screenshots/`](docs/screenshots)

---

## 1. Avvio in locale (2 minuti)

```bash
npm install
```

```bash
npm run dev
```

Apri l'indirizzo che compare (es. `http://localhost:5173`). **Senza chiavi Supabase la pagina parte in modalità Demo**: donazioni simulate ogni 4–8 secondi, indicatore «Demo» al posto di «LIVE».

Per vederla sul telefono nella stessa rete Wi-Fi usa l'indirizzo «Network» stampato da `npm run dev` (es. `http://192.168.1.20:5173`). Per la presentazione è più affidabile pubblicarla su Vercel (punto 3).

### Parametri URL

| Parametro | Effetto |
|---|---|
| `?ateneo=iulm` | Evidenzia la riga «Il tuo ateneo» e preseleziona l'ateneo nella donazione. Valori: `iulm`, `bocconi`, `cattolica`, `polimi`, `statale`, `bicocca`, `sanraffaele` (accettati anche `politecnico`, `unimi`, `unimib`, `unisr`, `unicatt`). Da usare nei QR di ogni ateneo. |
| `?demo=1` | Forza la modalità Demo anche se le chiavi ci sono (utile se in sala la rete è instabile). |
| `?admin=1` | Pannello nascosto per la presentazione: aggiungi una donazione a un ateneo scelto, metti in pausa la simulazione, azzera i dati demo. |
| `?utm_source=…` | Registrato nell'evento `qr_landing`. |

Si combinano: `?ateneo=bocconi&utm_source=qr_metro&admin=1`.

---

## 2. Collegare Supabase (classifica LIVE tra dispositivi)

1. Crea un progetto gratuito su [supabase.com](https://supabase.com) (regione consigliata: Europa, es. Frankfurt).
2. **SQL Editor → New query** → incolla tutto [`supabase/schema.sql`](supabase/schema.sql) → **Run**.
   Lo script crea tabelle, view aggregate, policy RLS, abilita Realtime sulla tabella `donations` e inserisce i dati illustrativi degli atenei. Si può rieseguire senza perdere le donazioni.
3. **Project Settings → API** (o **API Keys**): copia *Project URL* e la chiave pubblica **anon** (o **publishable**, `sb_publishable_…`).
   ⚠️ Mai la `service_role` / `secret`.
4. Copia `.env.example` in `.env` e compila:

   ```
   VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=la-tua-chiave-anon-o-publishable
   ```

5. Riavvia `npm run dev`: l'indicatore diventa **● LIVE**.

**Prova della demo:** apri la pagina su un portatile e su due telefoni, dona da un telefono scegliendo «Bocconi»: sul portatile la barra sale, la classifica si riordina se serve e compare «+3 € per Bocconi · adesso». Nei test locali l'aggiornamento è arrivato sull'altro dispositivo in circa 0,1 s dopo la scrittura nel database.

### Cosa garantisce la sicurezza (RLS)

Con la chiave pubblica, un utente anonimo può **solo**:
- leggere atenei, totali aggregati (`university_totals`, `milano_totals`) e le donazioni (che contengono solo ateneo, importo e ora: nessun dato personale; la lettura serve al feed e a Supabase Realtime, che consegna gli INSERT solo a chi può leggere la riga);
- inserire donazioni con importo **da 1 a 10 €**; la data è sempre quella del server.

Non può modificare né cancellare nulla. Verificato su Postgres 16: importo 11 € o 0 € rifiutati, `update`/`delete`/`truncate` rifiutati, `created_at` non impostabile.
Lato client c'è anche un limite anti-spam di **una donazione ogni 5 secondi per dispositivo**.

Per azzerare la demo dal database: SQL Editor → `truncate table public.donations;` (si torna ai valori iniziali illustrativi).

### Se la connessione cade

Se le chiavi mancano, il database non risponde o il websocket si chiude, la pagina **continua a funzionare** in modalità Demo (donazioni simulate, indicatore «Demo»). Riprova da sola a collegarsi e, appena torna, si riallinea ai totali veri e torna «LIVE». Ogni 30 secondi c'è anche un riallineamento automatico.

---

## 3. Pubblicare su Vercel

1. Su [vercel.com](https://vercel.com) → **Add New → Project** → importa questo repository.
2. Framework: **Vite** (rilevato in automatico). Build `npm run build`, output `dist`.
3. **Environment Variables**: aggiungi `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. **Deploy**. Ogni ateneo avrà il suo QR, es. `https://tuo-progetto.vercel.app/?ateneo=iulm&utm_source=qr`.

---

## 4. Struttura

```
src/config.js              testi, numeri, atenei, cause, importi (unico file da modificare)
src/live/store.js          dati live: Supabase Realtime + fallback Demo + anti-spam
src/lib/personalList.js    agente «La tua lista»: template JS, funzione isolata pronta per un'API
src/lib/socialCard.js      card 1080×1920 per le Stories (canvas)
src/lib/track.js           tracciamento KPI simulato (console)
src/components/…           sezioni della pagina
supabase/schema.sql        tabelle, view, RLS, realtime, dati iniziali
public/images/             foto della campagna
public/logos/              loghi degli atenei (vedi sotto)
```

**Loghi degli atenei**: metti i PNG trasparenti in `public/logos/` con questi nomi: `logo-iulm-oro.png`, `logo-bocconi-bianco.png`, `logo-cattolica-bianco.png`, `logo-polimi-bianco.png`. Se un file manca, la classifica mostra il nome dell'ateneo.

**Agente «La tua lista»**: nessuna chiamata AI. `generatePersonalList(answers)` è già asincrona e restituisce `{ items, sentences }`: per collegarla a un'API basta sostituirne il corpo con una `fetch` che restituisca lo stesso formato.

### Eventi KPI (console del browser)

`qr_landing` (ateneo, utm_source…) · `list_generated` · `donation_started` · `donation_completed` · `card_downloaded` · `card_shared` · `vote_cast` · `lab_signup`.
Nessun dato personale: per l'iscrizione al Lab viene registrato solo l'ateneo. Gli eventi sono anche in `window.__unaVintaEvents`.

### Accessibilità

Bottoni e radio veri, label su tutti i campi, contrasti AA verificati, target tocco ≥ 44 px, alt sulle immagini, classifica annunciata con `aria-live="polite"`, finestra di pagamento con focus gestito ed Esc, `prefers-reduced-motion` rispettato (niente animazioni di conteggio, riordino e lampeggio).

---

## 5. Screenshot per il deck (`docs/screenshots/`, mobile 390×844 @2x)

| File | Contenuto |
|---|---|
| `01-hero-classifica-live.png` | Hero + inizio classifica live senza scorrere |
| `02-classifica-aggiornamento-toast.png` | Donazione in arrivo: toast, riga che lampeggia, sorpasso di Bocconi |
| `03-agente-lista-generata.png` | Lista scritta a mano generata dall'agente |
| `04-donazione.png` / `04b-donazione-conferma-simulata.png` | Scelta ateneo e importo, poi la conferma simulata |
| `05a-dopo-donazione-barra-sale.png` | Ritorno alla classifica dopo la donazione |
| `05-ringraziamento-card.png` | Ringraziamento con anteprima della card |
| `card-stories-1080x1920.png` | La card scaricabile a piena risoluzione |
| `06-desktop-proiezione.png` | Versione desktop per il portatile proiettato (1440×900 @2x) |

Gli screenshot sono in modalità Demo, con i dati illustrativi.

---

## 6. Da collegare per la versione reale

- **Pagamenti ufficiali del Distretto**: sostituire la finestra simulata con i canali di donazione del Rotary Distretto 2041 / Rotary Foundation (Satispay Business, PSP per carte/Apple Pay/Google Pay). La donazione va scritta nel database **solo dal server**, dopo la conferma del provider (webhook firmato → Edge Function con la chiave `service_role`), togliendo l'inserimento anonimo da RLS.
- **Privacy / GDPR**: informativa vera e titolare del trattamento (il Distretto), base giuridica e consenso per le serate Lab, registro dei trattamenti, DPA con Supabase e Vercel, conservazione minima. Banner cookie se si attiva un analytics vero.
- **Chi gestisce i dati**: un referente del Distretto proprietario del progetto Supabase e degli accessi; backup; nessuno studente con chiavi di amministrazione.
- **Dominio rotary2041.it**: pubblicare come sezione del sito del Distretto (sottocartella o sottodominio), necessario per le campagne **Google Ad Grants**; QR e link UTM per ateneo, metro e Instagram.
- **Google Ad Grants**: account Grants del Distretto, conversioni (donazione completata) collegate a GA4 al posto di `track()`.
- **Anti-abuso**: limite per IP lato server (Edge Function) o captcha invisibile; con i pagamenti veri il problema sparisce, perché conta solo ciò che è stato pagato.
- **Contenuti da far validare al Distretto**: numero di studenti e obiettivi per ateneo, costo indicativo per dose (oggi 0,60 €), dati sulla polio e condizioni del raddoppio della Gates Foundation, uso dei loghi degli atenei e del marchio End Polio Now.
- **Braccialetto e totem**: un codice di conferma nella pagina di ringraziamento da mostrare al totem.
