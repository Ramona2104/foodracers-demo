/**
 * UNA VINTA – CHIUDIAMO LA PARTITA
 * File di configurazione unico: tutti i testi e i numeri della landing.
 *
 * ⚠️ I numeri degli atenei (studenti, obiettivi, raccolta iniziale) sono
 * ILLUSTRATIVI. Se li cambi qui, aggiorna anche i dati iniziali in
 * supabase/schema.sql (in modalità LIVE la classifica usa i valori del database).
 */

// Obiettivo: 1 € a studente, che con il raddoppio della Gates Foundation vale 3 €.
const GOAL_PER_STUDENT_EUR = 3

const universities = [
  // slug = valore del parametro ?ateneo= nel QR di ogni ateneo
  { slug: 'iulm', name: 'IULM', fullName: 'Università IULM', students: 6000, seedDonatedEur: 2473, logo: '/logos/logo-iulm-oro.png' },
  { slug: 'bocconi', name: 'Bocconi', fullName: 'Università Bocconi', students: 15000, seedDonatedEur: 6182, logo: '/logos/logo-bocconi-bianco.png' },
  { slug: 'cattolica', name: 'Cattolica', fullName: 'Università Cattolica del Sacro Cuore', students: 30000, seedDonatedEur: 9450, logo: '/logos/logo-cattolica-bianco.png' },
  { slug: 'polimi', name: 'Politecnico', fullName: 'Politecnico di Milano', students: 47000, seedDonatedEur: 15886, logo: '/logos/logo-polimi-bianco.png' },
  { slug: 'statale', name: 'Statale', fullName: 'Università degli Studi di Milano', students: 60000, seedDonatedEur: 16740, logo: null },
  { slug: 'bicocca', name: 'Bicocca', fullName: 'Università di Milano-Bicocca', students: 37000, seedDonatedEur: 10878, logo: null },
  { slug: 'sanraffaele', name: 'San Raffaele', fullName: 'Università Vita-Salute San Raffaele', students: 3000, seedDonatedEur: 1056, logo: null },
].map((u) => ({ ...u, goalEur: u.students * GOAL_PER_STUDENT_EUR }))

export const CONFIG = {
  campaign: {
    name: 'Una Vinta',
    tagline: 'Chiudiamo la partita',
    hashtag: '#UnaVinta',
    claim: 'Questa la chiudiamo noi.',
    subtitle: 'Non tutte le battaglie sono infinite. Questa possiamo vincerla adesso.',
    badge: '−99,9% casi di polio dal 1985',
    logoPlaceholder: 'Logo Rotary Distretto 2041 + End Polio Now',
  },

  // Moltiplicatore Gates Foundation: 1 € donato + 2 € aggiunti = 3 €
  match: {
    multiplier: 3,
    short: '1 € ne vale 3',
    note: 'Per ogni euro donato, la Gates Foundation ne aggiunge 2 (fino a 50 mln $ l\'anno).',
  },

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
    cta: 'Spunta la tua parte per il tuo ateneo',
    note: '% dell\'obiettivo di ogni ateneo, proporzionale al numero di studenti. Per ogni euro donato, la Gates Foundation ne aggiunge 2 (fino a 50 mln $ l\'anno).',
    feedTitle: 'Ultime donazioni',
    feedEmpty: 'In attesa della prossima donazione…',
    liveLabel: 'LIVE',
    demoLabel: 'Demo',
    connectingLabel: 'Connessione…',
    afterDonation: (amount, uni) => `Fatto! +${amount} per ${uni}. Guarda la tua barra salire.`,
    afterDonationCta: 'Crea la tua card',
  },

  whyNow: {
    eyebrow: 'Perché ora',
    title: 'L\'ultimo tratto tocca a noi.',
    stats: [
      { icon: 'calendar', value: '350.000', label: 'casi di polio nel mondo nel 1985' },
      { icon: 'trend', value: '−99,9%', label: 'casi di polio oggi' },
      { icon: 'pin', value: '2', label: 'Paesi in cui resiste ancora: Pakistan e Afghanistan' },
    ],
    body: [
      'Dal 1985 i casi di polio sono scesi del 99,9%. È la prova che il mondo si può cambiare davvero, una partita alla volta.',
      'Se chiudiamo l\'ultimo 0,1%, la polio sarà la seconda malattia umana mai eradicata, dopo il vaiolo. Manca poco, e il poco che manca è il tratto più importante.',
    ],
    imageAlt: 'Un post-it giallo su una colonna dell\'università: 1985 350.000 casi, oggi −99,9%, l\'ultimo tratto ancora da spuntare',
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
    prototypeBanner: 'Prototipo: nessun pagamento reale. I pagamenti sono simulati, la classifica è vera.',
    uniLabel: 'Per quale ateneo giochi?',
    uniPlaceholder: 'Scegli il tuo ateneo',
    amountLabel: 'Quanto vuoi donare?',
    amounts: [1, 2, 5, 10],
    defaultAmount: 2,
    multiplierLine: (a, b) => `Il tuo ${a} diventa ${b}`,
    multiplierSub: 'La Gates Foundation aggiunge 2 € per ogni euro donato.',
    payLabel: 'Come vuoi pagare?',
    payMethods: [
      { id: 'satispay', label: 'Satispay' },
      { id: 'card', label: 'Carta / Apple Pay / Google Pay' },
    ],
    modalTitle: 'Pagamento simulato',
    modalBody: (amount, uni, method) => `Stai donando ${amount} per ${uni} con ${method}. È una simulazione: non verrà addebitato nulla.`,
    confirm: 'Conferma la donazione',
    cancel: 'Annulla',
    processing: 'Registrazione in corso…',
    errorUni: 'Scegli il tuo ateneo per continuare.',
    rateLimited: (s) => `Hai appena donato: riprova tra ${s} secondi.`,
    savedLive: 'Donazione registrata: la classifica si aggiorna per tutti.',
    savedDemo: 'Modalità demo: donazione registrata solo su questo dispositivo.',
  },

  thanks: {
    eyebrow: 'Grazie',
    title: 'La tua parte l\'hai fatta.',
    body: (amount, total, uni) => `Il tuo ${amount} è diventato ${total} per ${uni}. Ora tocca ai tuoi amici: condividi la tua lista.`,
    cardHeadline: 'La mia parte l\'ho fatta.',
    cardMyPart: (uni) => `La mia parte per ${uni}`,
    download: 'Scarica per le Stories',
    share: 'Condividi',
    copyLink: 'Copia il link',
    copied: 'Link copiato',
    shareText: 'Questa la chiudiamo noi. La polio è al 99,9%: io la mia parte l\'ho fatta. #UnaVinta',
    cardAlt: 'Anteprima della card per le Stories con la tua lista e la scritta «La mia parte l\'ho fatta.»',
    defaultWon: 'Il primo esame',
    defaultProblem: 'Clima',
  },

  reward: {
    eyebrow: 'La ricompensa',
    title: 'I\'m part of the last 0.1%',
    body: 'Chi dona riceve il braccialetto Una Vinta: si ritira al totem del proprio ateneo mostrando la conferma della donazione. È il pass per le serate Una Vinta Lab.',
    steps: ['Spunta la tua parte', 'Mostra la conferma al totem del tuo ateneo', 'Entra alle serate Una Vinta Lab'],
    imageAlt: 'Una studentessa sorride e mostra al polso il braccialetto blu e oro con la scritta I\'m part of the last 0.1%',
  },

  next: {
    eyebrow: 'Una Vinta Lab',
    title: 'La prossima la scegliamo insieme',
    intro: 'Chiusa la polio, la prossima partita è a Milano. Vota la causa che vuoi chiudere insieme.',
    imageAlt: 'Studenti e professionisti attorno a un tavolo con computer e post-it durante una serata di lavoro',
    voteLabel: 'Quale causa di Milano chiudiamo dopo?',
    voteButton: 'Vota',
    votedLabel: 'Grazie, hai votato. Ecco come sta andando:',
    // Voti di partenza illustrativi
    causes: [
      { id: 'doposcuola', label: 'Un doposcuola nelle periferie', baseVotes: 412 },
      { id: 'parco', label: 'Il recupero di un parco di quartiere', baseVotes: 356 },
      { id: 'sport', label: 'Sport per ragazzi con disabilità', baseVotes: 389 },
      { id: 'studio', label: 'Uno spazio studio aperto la sera', baseVotes: 447 },
    ],
    labTitle: 'Iscriviti alle serate Una Vinta Lab',
    labBody: 'Studenti, professionisti e soci Rotary allo stesso tavolo, per trasformare la causa scelta in un progetto vero.',
    nameLabel: 'Nome',
    emailLabel: 'Email',
    uniLabel: 'Ateneo',
    privacyLabel: 'Ho letto l\'informativa privacy e acconsento a essere contattato per le serate Una Vinta Lab.',
    privacyLink: 'Leggi l\'informativa (segnaposto)',
    submit: 'Iscrivimi',
    success: (name) => `Ci vediamo al Lab, ${name}!`,
    simulatedNote: 'Prototipo: nessun dato viene salvato o inviato.',
  },

  rotary: {
    eyebrow: 'Il ruolo del Rotary',
    title: 'Competenze + Relazioni + Leadership = Azioni che cambiano il mondo',
    equation: ['Competenze', 'Relazioni', 'Leadership'],
    result: 'Azioni che cambiano il mondo',
    intro: 'Dal 1985 il Rotary guida la sfida alla polio con PolioPlus. Ora porta allo stesso tavolo studenti e professionisti di Milano.',
    cards: [
      { title: 'Competenze', body: 'Professionisti di ogni settore che mettono a disposizione quello che sanno fare.' },
      { title: 'Relazioni', body: 'Una rete che collega università, imprese e istituzioni della città.' },
      { title: 'Leadership', body: 'Persone che si prendono la responsabilità di portare un progetto fino in fondo.' },
    ],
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
    amountPool: [1, 1, 1, 2, 2, 2, 5, 5, 10], // importi in euro donati (prima del ×3)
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
