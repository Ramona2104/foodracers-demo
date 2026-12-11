# Note sulle scelte

## Cosa è reale e cosa è simulato

| Elemento | Stato |
|---|---|
| Navigazione, filtri, profilo My Diet, carrello, ordine, budget | Funzionanti, ma solo in memoria (si azzerano ricaricando o con "Ripristina") |
| Companion IA | Motore locale a regole. Il testo da modello linguistico è opzionale (vedi README) |
| Ristoranti, piatti, azienda, ordini | Inventati: `src/data/*.json` |
| Orario | Modalità presentazione di default: l'orologio parte alle 17:45 e avanza normalmente, qualunque sia l'ora vera; cliccandolo si salta a 17:30, 17:45, 18:15, 19:30, 20:10 o all'ora reale. La demo è ambientata giovedì 10 dicembre 2026 |
| Stato dell'ordine | Dipende dall'orologio demo: prima delle 18:30 ricevuto, fino alle 20:05 in preparazione, fino alle 20:30 in consegna, poi consegnato. In modalità presentazione si può ordinare anche dopo le 18:30; con l'ora reale no |
| Fattura, "Scarica PDF" | Anteprima calcolata dagli ordini. Il download è simulato |
| Consenso GDPR | Schermata dimostrativa, nessuna informativa legale completa |
| Promemoria serale | Simulato: notifica disegnata dentro il telefono, legata all'orologio demo. Nessuna notifica push reale |
| Login, pagamenti, mappe | Fuori perimetro, assenti |

## Scelte di prodotto

- **Data della demo.** Giovedì, perché è la sera con più ristoranti di turno (Trattoria Rossi, Verde Cucina, Il Pescato) e con il dato "30% senza glutine" della vista Ristorante.
- **Rotazione delle sere.** Ogni ristorante ha da 2 a 3 sere fisse dal lunedì al venerdì, e ogni sera ci sono 2-3 ristoranti di turno.
- **Commissioni.** Tra 15% e 20% a seconda del ristorante. Il confronto è con una piattaforma al 33%.
- **Fattura all'azienda.** Contiene solo il costo delle cene, divise per ristorante. Foodracers guadagna dalla commissione che trattiene ai ristoranti, non da un canone a carico dell'azienda.
- **Budget.** Il budget per cena (30 €) è un tetto: il carrello non permette di superarlo. Un secondo piatto è consentito se resta nel budget. Il budget mensile di riferimento è 18.000 €.
- **Ordini del mese.** Novembre 2026, 820 cene, 94 dipendenti attivi su 120. Sono generati con un seed fisso, quindi i numeri delle slide restano stabili.
- **Promemoria serale del companion.** Alle 17:30 il companion scrive al dipendente per chiedergli se si ferma e cosa gli va, ricordandogli di ordinare entro le 18:30. Alle 18:15 arriva un secondo e ultimo promemoria, solo se non ha ancora ordinato. Non scrive dopo la chiusura degli ordini, a chi ha già ordinato o a chi ha risposto "Stasera non mi fermo". Il dipendente può disattivarli in My Diet; gli orari sono in `company.json` (`reminders`).
- **Privacy.** L'azienda vede solo aggregati, il ristorante riceve solo le modifiche del piatto. Il consenso ai dati sanitari è separato da quello facoltativo per le statistiche anonime.

## Regole di sicurezza del companion

1. Un piatto con un allergene dichiarato dall'utente non viene mai proposto. Le intolleranze sono mappate sugli allergeni: lattosio → latte, glutine → glutine, solfiti → solfiti.
2. La dieta (vegetariana, vegana, pescetariana) è un filtro rigido.
3. Per un ingrediente da evitare, il companion seleziona la modifica "senza …" **solo se il ristorante l'ha dichiarata**. Altrimenti esclude il piatto.
4. Le modifiche selezionabili sono sempre e solo quelle in `modifications` del piatto.
5. Le modifiche non cambiano gli allergeni del piatto: per prudenza il piatto resta classificato con gli allergeni dichiarati.
6. Se si usa il modello linguistico, riceve solo i piatti già filtrati e scelti dal motore. Le card mostrate vengono sempre dal motore, mai dal modello.
7. Le kcal sono indicative. Il disclaimer ricorda che i consigli si basano sugli ingredienti dichiarati dai ristoranti.

## Stile

La grafica riprende la famiglia visiva del sito e dell'app Foodracers, a partire dagli screenshot forniti:

- **Font:** Rubik, il più vicino al carattere tondo e geometrico del sito. È incluso nel progetto (pacchetto `@fontsource-variable/rubik`, licenza SIL Open Font License), non caricato da Google Fonts.
- **Colori ricavati dalle immagini:** rosso `#EB4025` (principale), corallo `#EB6565`, senape `#E5B459`, azzurro `#54AFCE`, grigio chiaro `#F3F3F3` per i riquadri. Il verde resta solo per i tag dieta e gli stati "sicuro".
- **Forme:** pulsanti e filtri a pillola, card molto arrotondate con ombra morbida, icone bianche su quadrati colorati, macchie organiche negli angoli e dietro lo smartphone. Le macchie sono disegnate da zero in SVG, non copiate.
- **Loghi dei ristoranti:** cinque loghi originali in SVG (`src/components/art.jsx`), uno per ogni ristorante inventato, ciascuno col suo colore della palette: corallo per Trattoria Rossi, azzurro per Bowl Lab, senape per Osteria del Borgo, verde per Verde Cucina, blu petrolio per Il Pescato. Non riprendono loghi o marchi di attività reali.
- **Foto dei piatti:** 12 foto su 25 vengono da **Pexels, con licenza gratuita** (https://www.pexels.com/license/): si possono usare anche senza citare l'autore. Le altre 13 (tr1, tr2, tr3, tutti i piatti di Verde Cucina e del Pescato) sono foto fornite a parte: fonte e licenza sono da completare in `public/dishes/FONTI.txt`. Quattro hanno la filigrana o la firma di un sito di ricette (Ricette al Volo, GialloZafferano, Tavolartegusto, Rossella pane e cioccolato), quindi sono probabilmente protette da copyright: per la lezione vanno bene come segnaposto, ma prima di condividere la demo fuori dal corso conviene sostituirle con foto a licenza libera. L'elenco con il link di ogni foto è in `public/dishes/FONTI.txt`. Gli originali sono in `public/dishes/`; `scripts/prepare-dish-photos.py` li ritaglia tutti nello stesso quadrato, li riduce a 288 px e li comprime in WebP (`src/assets/dishes/`, circa 315 kB in tutto). Le foto compaiono nell'elenco dei piatti, nelle risposte del companion, nella scheda del piatto, nel carrello, nell'ordine confermato, nella vista Ristorante e tra i piatti più ordinati della vista Azienda. I piatti non adatti al profilo My Diet hanno la foto in grigio. Le foto sono indicative: alcune non corrispondono esattamente agli ingredienti dichiarati, che restano l'unico riferimento del companion.
- **Funziona senza internet:** loghi, foto dei piatti, font e favicon sono tutti dentro il file pubblicato. La pagina non scarica nulla da siti esterni.
- **Marchio:** solo la scritta "Foodracers for Business", senza logo. La striscia "concept universitario" resta in cima a ogni pagina.

Per cambiare i colori basta modificare le variabili in `src/index.css` (`--color-brand` e seguenti).

## Possibili sviluppi

- Salvare profilo e ordini nel browser (localStorage) per la demo su più dispositivi.
- Vista Racer, con il giro di ritiro delle 20:00-20:10.
- Più aziende e più sedi nella stessa sera, per mostrare l'effetto rete sul ristorante.
