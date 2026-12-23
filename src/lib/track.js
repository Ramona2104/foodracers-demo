/**
 * Tracciamento SIMULATO dei KPI: scrive gli eventi in console.
 * In produzione basta sostituire il corpo di track() con GA4 / Matomo ecc.
 * Mai dati personali: solo ateneo, importi, scelte di categoria.
 */
export function track(event, props = {}) {
  const payload = { event, ...props, ts: new Date().toISOString() }
  // eslint-disable-next-line no-console
  console.log(`%c[KPI] ${event}`, 'color:#17458F;font-weight:700', payload)
  if (typeof window !== 'undefined') {
    window.__unaVintaEvents = window.__unaVintaEvents || []
    window.__unaVintaEvents.push(payload)
  }
}
