/**
 * DATI SULLA POLIO – unica fonte dei numeri usati nella landing.
 *
 * Verificati l'11 dicembre 2026 su:
 *  - GPEI / polioeradication.org e OMS (scheda sulla poliomielite; comitato d'emergenza IHR, 46ª riunione, 13/11/2026)
 *  - Rotary / endpolio.org (PolioPlus, partnership con la Gates Foundation rinnovata a giugno 2025)
 *
 * Correzioni rispetto al brief:
 *  - i 350.000 casi l'anno in 125 Paesi sono la stima del 1988 (nascita della GPEI), non del 1985;
 *  - il −99,9% è calcolato dal 1988.
 *
 * Aggiorna `recentCases` / `currentYearCases` quando escono nuovi dati.
 */

export interface PolioSource {
  label: string
  url: string
}

export const POLIO = {
  lastVerified: '2026-12-11',

  /** Anno di lancio di PolioPlus da parte del Rotary */
  polioPlusYear: 1985,
  /** Anno di nascita della Global Polio Eradication Initiative */
  gpeiYear: 1988,

  /** Stima dei casi di polio selvaggia nel 1988 */
  baselineYear: 1988,
  baselineCases: 350_000,
  /** «oltre 125» Paesi endemici nel 1988 */
  baselineCountries: 125,

  /** Riduzione dei casi dal 1988 (dato GPEI / Rotary) */
  reductionPct: 99.9,

  endemicCountries: ['Pakistan', 'Afghanistan'] as const,

  /** Ultimo anno completo: casi di poliovirus selvaggio di tipo 1 (OMS) */
  recentCases: { year: 2025, count: 52 },
  /** Anno in corso, dato parziale (OMS, comitato d'emergenza IHR) */
  currentYearCases: { year: 2026, count: 29, asOf: '2026-11-13' },

  /** La polio colpisce soprattutto i bambini sotto questa età (anni) */
  mostAffectedUnderAge: 5,

  /** Malattie umane eradicate finora */
  eradicatedHumanDiseases: ['vaiolo'] as const,

  /** Partnership Rotary – Gates Foundation (rinnovata a giugno 2025, 3 anni) */
  gatesMatch: {
    ratio: 2, // 2 $ della Gates Foundation per ogni 1 $ raccolto dal Rotary
    multiplier: 3, // 1 donato → 3 per la polio
    capUsdPerYear: 50_000_000,
    renewedYear: 2025,
  },

  gpeiPartners: ['Rotary', 'OMS', 'UNICEF', 'CDC'] as const,
  gpeiLaterPartners: ['Gates Foundation', 'Gavi'] as const,
}

export const POLIO_SOURCES: PolioSource[] = [
  { label: 'polioeradication.org', url: 'https://polioeradication.org/' },
  { label: 'endpolio.org', url: 'https://www.endpolio.org/' },
  { label: 'OMS – Poliomielite', url: 'https://www.who.int/news-room/fact-sheets/detail/poliomyelitis' },
]
