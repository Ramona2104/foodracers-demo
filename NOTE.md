# Note sulle scelte

## Cosa è reale e cosa è simulato

| Elemento | Stato |
|---|---|
| Navigazione, filtri, profilo My Diet, carrello, ordine, budget | Funzionanti, ma solo in memoria (si azzerano ricaricando o con "Ripristina") |
| Companion IA | Motore locale a regole. Il testo da modello linguistico è opzionale (vedi README) |
| Ristoranti, piatti, azienda, ordini | Inventati: `src/data/*.json` |
| Orario | Simulato ("Ora demo"). La demo è ambientata giovedì 10 dicembre 2026 |
| Stato dell'ordine | Dipende dall'orologio demo: prima delle 18:30 ricevuto, fino alle 20:05 in preparazione, fino alle 20:30 in consegna, poi consegnato |
| Fattura, "Scarica PDF" | Anteprima calcolata dagli ordini. Il download è simulato |
| Consenso GDPR | Schermata dimostrativa, nessuna informativa legale completa |
| Login, pagamenti, mappe, notifiche | Fuori perimetro, assenti |

## Scelte di prodotto

- **Data della demo.** Giovedì, perché è la sera con più ristoranti di turno (Trattoria Rossi, Verde Cucina, Il Pescato) e con il dato "30% senza glutine" della vista Ristorante.
- **Rotazione delle sere.** Ogni ristorante ha da 2 a 3 sere fisse dal lunedì al venerdì, e ogni sera ci sono 2-3 ristoranti di turno.
- **Commissioni.** Tra 15% e 20% a seconda del ristorante. Il confronto è con una piattaforma al 33%.
- **Ricavo dal lato azienda.** Oltre alle commissioni dei ristoranti, ho aggiunto un **canone di servizio di 1,50 € a cena** in fattura. È un'ipotesi di modello di business che non compare nel brief: si può togliere mettendo `serviceFeePerDinner` a 0 in `company.json`.
- **Budget.** Il budget per cena (30 €) è un tetto: il carrello non permette di superarlo. Un secondo piatto è consentito se resta nel budget. Il budget mensile di riferimento è 18.000 €.
- **Ordini del mese.** Novembre 2026, 820 cene, 94 dipendenti attivi su 120. Sono generati con un seed fisso, quindi i numeri delle slide restano stabili.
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

I colori del marchio Foodracers non erano verificabili da qui, perché il sito non era raggiungibile dall'ambiente di sviluppo. Ho usato un rosso-arancio caldo (`#E8452C`) come colore principale, con il verde per i tag dieta. Per cambiarli basta modificare le variabili in `src/index.css` (`--color-brand` e seguenti). Il marchio è solo testuale ("Foodracers for Business"), senza logo.

## Possibili sviluppi

- Salvare profilo e ordini nel browser (localStorage) per la demo su più dispositivi.
- Vista Racer, con il giro di ritiro delle 20:00-20:10.
- Più aziende e più sedi nella stessa sera, per mostrare l'effetto rete sul ristorante.
