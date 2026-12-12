/**
 * UNA VINTA – CHIUDIAMO LA PARTITA
 * File di configurazione unico: tutti i testi e i numeri della landing.
 *
 * ⚠️ I numeri degli atenei (studenti, obiettivi, raccolta iniziale) sono
 * ILLUSTRATIVI. Se li cambi qui, aggiorna anche i dati iniziali in
 * supabase/schema.sql (in modalità LIVE la classifica usa i valori del database).
 */

import { POLIO, POLIO_SOURCES } from './data/polio'

const fmt = (n) => new Intl.NumberFormat('it-IT').format(n)
const pct = (n) => `${String(n).replace('.', ',')}%`
const capMln = POLIO.gatesMatch.capUsdPerYear / 1_000_000
const MATCH_RULE = `Per ogni euro donato al Rotary, la Gates Foundation ne aggiunge ${POLIO.gatesMatch.ratio}, fino a ${capMln} mln $ l'anno.`

// Obiettivo: 1 € a studente, che con il raddoppio della Gates Foundation vale 3 €.
const GOAL_PER_STUDENT_EUR = 3

const universities = [
  // slug = valore del parametro ?ateneo= nel QR di ogni ateneo
  { slug: 'iulm', name: 'IULM', fullName: 'Università IULM', students: 6000, seedDonatedEur: 2473, seedSupporters: 214, logo: '/logos/logo-iulm-bianco.png' },
  { slug: 'bocconi', name: 'Bocconi', fullName: 'Università Bocconi', students: 15000, seedDonatedEur: 6182, seedSupporters: 388, logo: '/logos/logo-bocconi-bianco.png' },
  { slug: 'cattolica', name: 'Cattolica', fullName: 'Università Cattolica del Sacro Cuore', students: 30000, seedDonatedEur: 9450, seedSupporters: 301, logo: '/logos/logo-cattolica-bianco.png' },
  { slug: 'polimi', name: 'Politecnico', fullName: 'Politecnico di Milano', students: 47000, seedDonatedEur: 15886, seedSupporters: 452, logo: '/logos/logo-polimi-bianco.png' },
  { slug: 'statale', name: 'Statale', fullName: 'Università degli Studi di Milano', students: 60000, seedDonatedEur: 16740, seedSupporters: 517, logo: null },
  { slug: 'bicocca', name: 'Bicocca', fullName: 'Università di Milano-Bicocca', students: 37000, seedDonatedEur: 10878, seedSupporters: 296, logo: null },
  { slug: 'sanraffaele', name: 'San Raffaele', fullName: 'Università Vita-Salute San Raffaele', students: 3000, seedDonatedEur: 1056, seedSupporters: 97, logo: null },
].map((u) => ({ ...u, goalEur: u.students * GOAL_PER_STUDENT_EUR }))

export const CONFIG = {
  campaign: {
    name: 'Una Vinta',
    tagline: 'Chiudiamo la partita',
    hashtag: '#UnaVinta',
    claim: 'Questa la chiudiamo noi.',
    subtitle: 'Non tutte le battaglie sono infinite. Questa possiamo vincerla adesso.',
    badge: `−${pct(POLIO.reductionPct)} casi di polio dal ${POLIO.baselineYear}`,
    logoPlaceholder: 'Logo Rotary Distretto 2041 + End Polio Now',
    // Loghi ufficiali (forniti dal team): se i file non ci sono, resta il segnaposto qui sopra
    officialLogos: [
      { src: '/logos/rotary-distretto-2041.png', alt: 'Rotary Distretto 2041' },
      { src: '/logos/end-polio-now.png', alt: 'End Polio Now' },
    ],
  },

  // Moltiplicatore Gates Foundation: 1 € donato + 2 € aggiunti = 3 €
  match: {
    multiplier: POLIO.gatesMatch.multiplier,
    short: `1 € ne vale ${POLIO.gatesMatch.multiplier}`,
    note: MATCH_RULE,
  },

  // Pagina donazioni ufficiale Rotary (variabile d'ambiente NEXT_PUBLIC_DONATION_URL).
  // Senza variabile si apre una pagina segnaposto del prototipo.
  donationUrl: import.meta.env.NEXT_PUBLIC_DONATION_URL || '/donazione-simulata.html',
  privacyUrl: '/privacy.html',

  // Cosa conta il derby: 'stima' = intenti di donazione (prototipo), 'confermate' = solo donazioni confermate dal Distretto
  derbySource: 'stima',

  // Ancore per gli annunci (non cambiarle senza aggiornare le campagne)
  anchors: { polio: 'polio', dona: 'dona', lab: 'lab', derby: 'classifica' },

  // Costo indicativo di una dose di vaccino, usato per «dosi finanziate» (illustrativo: da verificare con il Distretto)
  doseCostEur: 0.6,
  goalPerStudentEur: GOAL_PER_STUDENT_EUR,
  universities,
  // Alias accettati nel parametro ?ateneo=
  universityAliases: {
    politecnico: 'polimi', unimi: 'statale', unimib: 'bicocca', unisr: 'sanraffaele',
    'san-raffaele': 'sanraffaele', unicatt: 'cattolica', unibocconi: 'bocconi',
  },

  leaderboard: {
    title: 'Chi chiude la partita?',
    eyebrow: 'La sfida tra le università di Milano',
    cityLabel: 'Milano insieme',
    dosesLabel: (funded, goal) => `${funded} dosi finanziate su ${goal}`,
    cityPctLabel: "dell'obiettivo cittadino",
    leaderLabel: 'In testa',
    yourUniLabel: 'Il tuo ateneo',
    cta: 'Gioca per il tuo ateneo',
    note: `% dell'obiettivo di ogni ateneo, proporzionale al numero di studenti. ${MATCH_RULE}`,
    estimateNote: 'Stima: euro calcolati dagli intenti di donazione raccolti sulla pagina, in attesa della conferma del Distretto.',
    estimateTag: 'stima',
    supportersLabel: (n) => `${n} tifosi`,
    feedSupporter: 'nuovo tifoso',
    toastSupporter: (uni) => `Nuovo tifoso per ${uni}`,
    stripLeader: (uni, p) => `In testa: ${uni} ${p}`,
    stripCta: 'Guarda la sfida',
    feedTitle: 'In diretta dal derby',
    feedEmpty: 'In attesa della prossima donazione…',
    liveLabel: 'LIVE',
    demoLabel: 'Demo',
    connectingLabel: 'Connessione…',
    afterDonation: (amount, uni) => `La tua parte è in campo: +${amount} per ${uni}. Guarda la barra salire.`,
    afterDonationCta: 'Vai alla tua card',
  },

  polio: {
    eyebrow: 'A che punto siamo',
    title: 'Sai a che punto è la polio?',
    what: `La poliomielite è un virus che colpisce soprattutto i bambini sotto i ${POLIO.mostAffectedUnderAge} anni e può causare paralisi permanente. Non esiste una cura, ma esiste un vaccino.`,
    timeline: [
      {
        year: String(POLIO.polioPlusYear),
        title: 'Il Rotary lancia PolioPlus',
        body: 'Il primo impegno per vaccinare contro la polio tutti i bambini del mondo.',
      },
      {
        year: String(POLIO.gpeiYear),
        title: 'Nasce la Global Polio Eradication Initiative',
        body: `${POLIO.gpeiPartners.join(', ')}; poi ${POLIO.gpeiLaterPartners.join(' e ')}. Allora si stimavano circa ${fmt(POLIO.baselineCases)} casi l'anno in oltre ${POLIO.baselineCountries} Paesi.`,
      },
      {
        year: 'Oggi',
        title: `−${pct(POLIO.reductionPct)} dei casi`,
        body: `Restano ${POLIO.endemicCountries.length} Paesi endemici, ${POLIO.endemicCountries.join(' e ')}. Nel ${POLIO.recentCases.year}: ${POLIO.recentCases.count} casi di polio selvaggia in tutto il mondo.`,
      },
      {
        year: 'Domani',
        title: 'La seconda della storia',
        body: `Sarebbe solo la seconda malattia umana eradicata nella storia, dopo il ${POLIO.eradicatedHumanDiseases[0]}.`,
      },
    ],
    hardTitle: 'Perché l\'ultimo tratto è il più difficile',
    hard: [
      { icon: 'mountain', title: 'Zone difficili da raggiungere', body: 'Il virus resiste dove arrivare è più complicato: aree remote, di confine o instabili.' },
      { icon: 'child', title: 'Ogni bambino va vaccinato', body: 'Non basta la maggior parte: va raggiunto anche l\'ultimo bambino, ogni volta.' },
      { icon: 'radar', title: 'La sorveglianza non si ferma', body: 'Bisogna continuare a cercare il virus finché non sparisce del tutto.' },
    ],
    whyUsLabel: 'Perché ci riguarda',
    whyUs: 'Finché il virus circola da qualche parte, può tornare ovunque.',
    donationTitle: 'Cosa fa la tua donazione',
    donationRule: MATCH_RULE,
    matchVisual: { you: 'tu', gates: 'Gates Foundation', total: 'per la polio' },
    cta: 'Chiudiamo la partita',
    ctaSecondary: 'Guarda la sfida tra atenei',
    sourcesLabel: 'Fonti',
    sources: POLIO_SOURCES,
    verified: `Dati verificati a dicembre 2026. Casi ${POLIO.currentYearCases.year} al ${POLIO.currentYearCases.asOf.split('-').reverse().join('/')}: ${POLIO.currentYearCases.count} (dato provvisorio OMS).`,
  },

  agent: {
    eyebrow: 'La tua lista',
    title: 'Vuoi cambiare il mondo? Inizia da una lista.',
    intro: 'Tre domande, trenta secondi. Ti scriviamo la lista delle partite che puoi chiudere.',
    imageAlt: 'Un quaderno aperto con una lista scritta a mano e una penna dorata',
    stepLabel: (n, tot) => `Domanda ${n} di ${tot}`,
    next: 'Avanti',
    back: 'Indietro',
    generate: 'Scrivi la mia lista',
    writing: 'Sto scrivendo la tua lista…',
    restart: 'Rifai la lista',
    otherLabel: 'Altro (scrivilo tu)',
    questions: [
      {
        id: 'won',
        type: 'text',
        label: 'Qual è una battaglia che hai già vinto?',
        placeholder: 'Es. ho passato l\'esame più difficile',
        suggestions: ['La maturità', 'L\'esame più difficile', 'La patente al primo colpo', 'La mia prima mezza maratona'],
      },
      {
        id: 'problem',
        type: 'choice',
        label: 'Quale problema del mondo vorresti chiudere?',
        options: [
          { id: 'clima', label: 'Clima' },
          { id: 'disuguaglianze', label: 'Disuguaglianze' },
          { id: 'lavoro', label: 'Lavoro per i giovani' },
          { id: 'salute', label: 'Salute' },
          { id: 'istruzione', label: 'Istruzione' },
        ],
      },
      {
        id: 'skill',
        type: 'choice',
        label: 'In cosa sei bravo?',
        options: [
          { id: 'comunicazione', label: 'Comunicazione' },
          { id: 'numeri', label: 'Numeri' },
          { id: 'organizzare', label: 'Organizzare' },
          { id: 'tecnologia', label: 'Tecnologia' },
          { id: 'creativita', label: 'Creatività' },
        ],
      },
    ],
    listTitle: 'La mia lista',
    tagNext: 'Prossima',
    polioItem: 'Polio 99,9%',
    tagAlmost: 'Quasi chiusa',
    cta: 'Spunta la tua parte',
    // Template delle frasi personalizzate ({won}, {problem}, {skill}, {skillAction}, {skillPeople})
    skillActions: {
      comunicazione: 'far arrivare le idee alle persone giuste',
      numeri: 'trasformare i dati in decisioni',
      organizzare: 'mettere in fila le cose finché non succedono',
      tecnologia: 'costruire strumenti che funzionano davvero',
      creativita: 'trovare la strada che gli altri non vedono',
      altro: 'fare la differenza a modo tuo',
    },
    skillPeople: {
      comunicazione: 'chi sa comunicare',
      numeri: 'chi sa leggere i numeri',
      organizzare: 'chi sa organizzare',
      tecnologia: 'chi sa usare la tecnologia',
      creativita: 'chi ha idee nuove',
      altro: 'chi ha il tuo talento',
    },
    sentenceTemplates: [
      'Hai già chiuso «{won}»: sai che le partite si vincono. Con il tuo talento per {skillAction}, «{problem}» può essere la prossima.',
      'Intanto c\'è una partita al 99,9%: la polio. Per chiudere l\'ultimo tratto serve anche {skillPeople}. Come te.',
    ],
  },

  donate: {
    eyebrow: 'Dona',
    title: 'Spunta la tua parte',
    intro: 'La donazione avviene sulla pagina ufficiale del Rotary. Qui scegli per chi giochi: al resto pensiamo noi.',
    prototypeBanner: 'Prototipo: la pagina donazioni ufficiale è un segnaposto e nessun pagamento è reale.',
    step1: 'Per chi giochi?',
    step2: 'Quanto vuoi donare?',
    step3: 'Vuoi sapere come finisce?',
    step3Optional: 'facoltativo',
    amounts: [5, 10, 20],
    defaultAmount: 10,
    otherLabel: 'Altro',
    otherInputLabel: 'Importo in euro',
    minAmount: 1,
    maxAmount: 1000,
    matchLine: `1 € ne vale 3: la Gates Foundation raddoppia ogni euro (2 per 1, fino a ${capMln} mln $ l'anno)`,
    emailLabel: 'Email',
    emailPlaceholder: 'nome@esempio.it',
    optinLabel: 'Tienimi aggiornato su come finisce la partita e sulle serate Una Vinta Lab',
    emailHint: 'Senza questa spunta l\'email non viene salvata.',
    privacyLink: 'Informativa privacy',
    submit: 'Dona e chiudiamo la partita',
    submitHintNoUni: 'Scegli prima il tuo ateneo.',
    saving: 'Un attimo…',
    newTabNote: 'Si apre la pagina donazioni ufficiale del Rotary in una nuova scheda.',
    errorEmail: 'Controlla l\'email.',
    errorOptinNoEmail: 'Scrivi l\'email per ricevere gli aggiornamenti, oppure togli la spunta.',
    errorAmount: (min, max) => `Scegli un importo tra ${min} e ${max} €.`,
    rateLimited: (s) => `Hai appena giocato: riprova tra ${s} secondi.`,
    errorSave: 'Non siamo riusciti a registrare la tua scelta. Riprova tra qualche secondo.',
    // «Non ora? Gioca lo stesso»
    notNow: 'Non ora? Gioca lo stesso',
    supporterTitle: 'Entra come tifoso',
    supporterBody: 'Conti nel derby come tifoso, separato dagli euro.',
    supporterConsent: 'Tienimi aggiornato su come finisce la partita e sulle serate Una Vinta Lab',
    supporterSubmit: 'Gioca lo stesso',
    supporterDone: 'Sei in squadra. Ti scriviamo quando manca poco.',
    supporterDuplicate: 'Sei già in squadra: ti scriviamo quando manca poco.',
    uniPlaceholder: 'Scegli il tuo ateneo',
  },

  thanks: {
    eyebrow: 'Grazie',
    title: 'La tua parte è in campo',
    body: (amount, total, uni) => `Hai scelto di donare ${amount} per ${uni}: con il raddoppio della Gates Foundation diventano ${total}. Completa la donazione nella pagina del Rotary che si è aperta.`,
    popupBlocked: 'La pagina donazioni non si è aperta?',
    openDonation: 'Apri la pagina donazioni',
    toDerby: 'Guarda la tua barra nel derby',
    toLab: 'Scegli la prossima battaglia',
    cardHeadline: 'La mia parte l\'ho fatta.',
    cardMyPart: (uni) => `La mia parte per ${uni}`,
    download: 'Scarica per le Stories',
    share: 'Condividi',
    copyLink: 'Copia il link',
    copied: 'Link copiato',
    shareText: `Questa la chiudiamo noi: ${pct(POLIO.reductionPct)} di casi di polio in meno dal ${POLIO.baselineYear}, manca l'ultimo tratto. Io la mia parte l'ho fatta. #UnaVinta`,
    cardAlt: 'Anteprima della card per le Stories con la tua lista e la scritta «La mia parte l\'ho fatta.»',
    defaultWon: 'Il primo esame',
    defaultProblem: 'Clima',
    demoNote: 'Modalità demo: la tua scelta è registrata solo su questo dispositivo.',
  },

  reward: {
    eyebrow: 'La ricompensa',
    title: 'I\'m part of the last 0.1%',
    body: 'Chi dona riceve il braccialetto Una Vinta: si ritira al totem del proprio ateneo mostrando la ricevuta della donazione. È il pass per le serate Una Vinta Lab.',
    steps: ['Spunta la tua parte', 'Mostra la ricevuta al totem del tuo ateneo', 'Entra alle serate Una Vinta Lab'],
    imageAlt: 'Una studentessa sorride e mostra al polso il braccialetto blu e oro con la scritta I\'m part of the last 0.1%',
  },

  lab: {
    kicker: 'Questa la chiudiamo noi. La prossima la scegliamo insieme.',
    eyebrow: 'Rotary e Rotaract',
    title: 'La prossima battaglia la scegli tu.',
    columns: [
      {
        title: 'Il Rotary',
        body: 'Dal 1985 guida la lotta alla polio, insieme a OMS, UNICEF e Gates Foundation. È una rete di professionisti che realizza progetti concreti nella propria città.',
      },
      {
        title: 'Il Rotaract',
        body: 'È il Rotary dei 18–30 anni. Puoi portare un\'idea, lavorarci con professionisti del Rotary e farla diventare un progetto vero a Milano.',
      },
    ],
    equation: ['Competenze', 'Relazioni', 'Leadership'],
    equationResult: 'Azioni che cambiano il mondo',
    logos: [
      // Prima prova il logo ufficiale (png), poi il segnaposto svg
      { srcs: ['/logos/rotary-distretto-2041.png', '/logos/rotary-distretto-2041.svg'], alt: 'Rotary Distretto 2041', tile: 'blue' }, // logo bianco: va su fondo blu
      { srcs: ['/logos/rotaract.png', '/logos/rotaract.svg'], alt: 'Rotaract', tile: 'white' },
    ],
    // Resta visibile finché la partnership non è confermata
    rotaractConfirmed: false,
    statusNote: 'I club Rotaract del Distretto 2041 sono partner in fase di coinvolgimento.',
    boxTitle: 'Una Vinta Lab',
    boxBody: 'Serate in ateneo con il Rotaract, in cui si sceglie e si progetta la prossima causa.',
    imageAlt: 'Studenti e professionisti attorno a un tavolo con computer e post-it durante una serata di lavoro',
    voteLabel: 'Da dove partiamo? Vota una causa di Milano',
    voteButton: 'Vota',
    votedLabel: 'Grazie, hai votato. Ecco come sta andando:',
    // Voti di partenza illustrativi
    causes: [
      { id: 'doposcuola', label: 'Un doposcuola nelle periferie', baseVotes: 412 },
      { id: 'parco', label: 'Il recupero di un parco di quartiere', baseVotes: 356 },
      { id: 'sport', label: 'Sport per ragazzi con disabilità', baseVotes: 389 },
      { id: 'studio', label: 'Uno spazio studio aperto la sera', baseVotes: 447 },
    ],
    formTitle: 'Entra nel Lab',
    nameLabel: 'Nome',
    emailLabel: 'Email',
    uniLabel: 'Ateneo',
    battleLabel: 'Che battaglia vorresti chiudere?',
    battleOptional: 'facoltativo',
    privacyLabel: 'Ho letto l\'informativa privacy e acconsento a essere contattato per le serate Una Vinta Lab.',
    privacyLink: 'Informativa privacy',
    submit: 'Entra in squadra',
    saving: 'Un attimo…',
    success: (name) => `Sei in squadra, ${name}! Ti scriviamo per la prima serata.`,
    errorSave: 'Non siamo riusciti a salvare l\'iscrizione. Riprova tra qualche secondo.',
    demoNote: 'Modalità demo: l\'iscrizione non viene salvata.',
    rotaractLabel: 'Scopri il Rotaract Milano',
    rotaractUrl: '#rotaract-milano', // segnaposto
  },

  footer: {
    prototype: 'Prototipo realizzato per il contest IULM × Rotary Distretto 2041 – dati illustrativi',
    production: 'In attuazione: sezione di rotary2041.it con canali di donazione ufficiali del Distretto',
    images: 'Immagini illustrative generate con AI',
  },

  stickyCta: 'Spunta la tua parte',

  // Modalità demo: donazioni simulate
  demo: {
    minDelayMs: 4000,
    maxDelayMs: 8000,
    amountPool: [5, 5, 5, 10, 10, 10, 20, 2, 1], // importi in euro donati (prima del ×3)
    supporterShare: 0.25, // quota di eventi simulati che sono «tifosi»
  },

  rateLimitSeconds: 5,
  feedSize: 5,
}

export const formatEur = (n) => `${formatInt(n)} €`

export function formatInt(n) {
  try {
    return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' }).format(Math.round(n))
  } catch {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  }
}

export function formatPct(n, digits = 1) {
  return `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n)}%`
}
