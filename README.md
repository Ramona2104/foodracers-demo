# Foodracers for Business – demo cliccabile

Prototipo per il corso *Strategic Management & Digital Technologies* (IULM). Mostra la proposta di rilancio di Foodracers come piattaforma delle **cene in ufficio** per società di consulenza, servite da **ristoranti indipendenti** a sere fisse.

Tre viste, selezionabili dal menu in alto:

- **Dipendente**: in cornice smartphone, con il companion IA, i piatti di stasera, il profilo My Diet con consenso GDPR art. 9 e lo stato dell'ordine.
- **Ristorante**: il calendario delle sere fisse, i piatti prenotati stasera, il riepilogo del mese e cosa chiedono i dipendenti.
- **Azienda**: KPI, cene per sera, regole del programma, indicatore benessere e la fattura unica.

Nessun backend, login o pagamento: i dati sono finti e stanno in `src/data/*.json`.

## Avvio

Serve Node.js 20 o superiore.

```bash
npm install && npm run dev
```

Poi apri http://localhost:5173. Ogni vista ha un indirizzo proprio: `#dipendente`, `#ristorante` e `#azienda`.

Altri comandi:

| Comando | Cosa fa |
|---|---|
| `npm run build:single` | Crea un unico file `dist-single/index.html`, da aprire anche offline o da pubblicare |
| `npm run data` | Rigenera `src/data/orders.json` (deterministico, sempre uguale) |
| `npm run screenshots` | Con `npm run dev` attivo, rigenera le immagini 16:9 in `screenshots/` (richiede Playwright) |

### Companion con un modello linguistico (opzionale)

Di default il companion risponde in locale, con un motore a regole, e funziona offline. Se avvii `npm run dev` con una chiave API Anthropic (variabile d'ambiente `ANTHROPIC_API_KEY`, oppure nel file `.env`), è un modello linguistico a scrivere il testo della risposta. In alto compare il badge "IA: modello linguistico".

Il modello riceve **solo i piatti già scelti dal motore locale**, già filtrati per allergeni, dieta e budget. Non può quindi inventare piatti né modifiche. Se la chiamata fallisce, si torna alla risposta simulata. La chiave resta sul server di sviluppo e non arriva mai al browser.

## Come fare la demo in 60 secondi

**Modalità presentazione (attiva di default).** La demo non dipende dall'ora vera: si può presentare anche all'ora di pranzo. L'orologio in alto parte alle **17:45** di un giorno lavorativo (giovedì 10 dicembre, la data dei dati di esempio) e da lì avanza normalmente. A quell'ora il promemoria del companion delle 17:30 è già arrivato, gli ordini sono aperti e si vede il conto alla rovescia alla chiusura delle 18:30. In modalità presentazione l'orario non blocca mai il percorso "aggiungi piatto → carrello → conferma ordine".

Cliccando l'orologio (la scritta "demo" accanto all'ora) si apre un piccolo menu per saltare a **17:30** (arriva il primo promemoria), **17:45**, **18:15** (secondo promemoria), **19:30** (ordini chiusi, in preparazione) o **20:10** (ordine in consegna), oppure per passare all'**ora reale** del computer: in quel caso valgono le regole vere e dopo le 18:30 non si può più ordinare. "Ripristina" riporta tutto all'inizio, alle 17:45.

0. **Promemoria (5 s)**: appena si apre la vista Dipendente, sul telefono c'è la notifica del companion delle 17:30: "stasera ti fermi in ufficio? Dimmi cosa ti va e prenota la cena entro le 18:30". Chiudila con la ×; nel companion lo stesso messaggio ha le risposte rapide *Sì, mi fermo: scegli tu* e *Stasera non mi fermo*. Facoltativo: dal menu dell'orologio, **18:15** fa arrivare il secondo promemoria ("mancano 15 minuti"), solo se non hai ancora ordinato.
1. **My Diet (10 s)**: nella vista Dipendente tocca *My Diet*. Mostra il consenso esplicito ai dati sanitari, spunta la casella e premi *Acconsento e continua*. Il profilo di esempio ha allergia alla frutta a guscio ed evita i peperoni. Premi *Salva e chiedi al companion*.
2. **Companion (20 s)**: tocca "Qualcosa di leggero, niente latticini". Propone il pollo di Trattoria Rossi con la modifica «senza peperoni» già selezionata, perché il ristorante la consente, e il branzino alla griglia del Pescato. Indica anche budget residuo e kcal. Scorrendo, nell'elenco dei piatti l'insalata con gli anacardi (frutta a guscio) risulta *non adatta al tuo profilo*.
3. **Ordine (10 s)**: premi *Ordina per le 20:30* su un piatto, poi *Aggiungi all'ordine* e *Ordina per le 20:30*. Dal menu dell'orologio scegli **19:30**: l'ordine passa a "In preparazione"; con **20:10** è "In consegna".
4. **Ristorante (10 s)**: nella vista Ristorante (Trattoria Rossi) compare "Ordini confermati: puoi iniziare a preparare", con 18 piatti prenotati e il dettaglio delle modifiche. Se al punto 3 hai ordinato il pollo, i piatti sono 19 e compare anche «senza peperoni». Più in basso trovi il confronto con una commissione del 33% e il dato "il giovedì il 30% ha chiesto opzioni senza glutine".
5. **Azienda (10 s)**: nella vista Azienda trovi 94 dipendenti attivi su 120, 820 cene, la spesa rispetto al budget e la fattura unica del mese. Con i pulsanti +/− cambi il budget per cena, e la vista Dipendente si aggiorna subito.

## Struttura

```
src/
  data/            restaurants.json, dishes.json, company.json, orders.json
  lib/data.js      caricamento dati, allergeni UE, formattazione
  lib/companion.js motore del companion (regole di sicurezza) + chiamata opzionale al modello
  components/ui.jsx   icone, card, tag e forme decorative
  components/art.jsx  loghi dei ristoranti (SVG originali) e foto dei piatti
  assets/dishes/      foto dei piatti ritagliate e compresse (incluse nel file pubblicato)
  views/           Employee.jsx, Restaurant.jsx, Company.jsx
scripts/
  generate-orders.mjs   genera un mese di ordini finti
  companion-api.mjs     endpoint opzionale /api/companion (solo in sviluppo)
  screenshots.mjs       immagini per le slide
  prepare-dish-photos.py  ritaglia e comprime le foto dei piatti (richiede Pillow)
public/dishes/      foto originali dei piatti (Pexels) e FONTI.txt
screenshots/        PNG 16:9 (3200×1800)
NOTE.md             scelte fatte e cosa resta simulato
```
