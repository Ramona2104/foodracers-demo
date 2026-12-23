import { useEffect, useState } from 'react'
import { CONFIG } from './config'
import { PARAMS } from './lib/params'
import { track } from './lib/track'
import { smoothScrollTo } from './lib/motion'
import { getLiveState } from './live/store'
import { Hero } from './components/Hero'
import { PolioStatus } from './components/PolioStatus'
import { Leaderboard } from './components/Leaderboard'
import { ListAgent } from './components/ListAgent'
import { Donate } from './components/Donate'
import { LabSection, Reward, Footer } from './components/Sections'
import { AdminPanel } from './components/AdminPanel'
import { StickyCta } from './components/StickyCta'

let landed = false

/**
 * Arrivo diretto da un annuncio (es. …/#dona): la sezione esiste solo dopo il
 * render di React, quindi il salto nativo del browser va rifatto a mano.
 * Si ripete dopo il caricamento delle immagini, che spostano il layout.
 */
function useInitialHashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id || !document.getElementById(id)) return
    // 'instant': con scroll-behavior: smooth nel CSS, 'auto' diventerebbe un'animazione
    const jump = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    requestAnimationFrame(jump)

    // Per ~3 s riallinea se immagini e font spostano il layout, finché l'utente non scorre da sé
    let done = false
    const stop = () => { done = true; cleanup() }
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { if (!done) jump() }) : null
    ro?.observe(document.body)
    const onLoad = () => { if (!done) jump() }
    window.addEventListener('load', onLoad)
    const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown']
    evs.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    const timer = setTimeout(stop, 3000)
    function cleanup() {
      ro?.disconnect()
      clearTimeout(timer)
      window.removeEventListener('load', onLoad)
      evs.forEach((e) => window.removeEventListener(e, stop))
    }
    return cleanup
  }, [])
}

export default function App() {
  const [myUni, setMyUni] = useState(PARAMS.ateneo)
  const [listResult, setListResult] = useState(null)
  const [donation, setDonation] = useState(null)

  useInitialHashScroll()

  useEffect(() => {
    if (landed) return // StrictMode in sviluppo monta due volte
    landed = true
    track('qr_landing', {
      ateneo: PARAMS.ateneo,
      ateneo_param: PARAMS.ateneoRaw,
      anchor: window.location.hash || null,
      utm_source: PARAMS.utmSource,
      utm_medium: PARAMS.utmMedium,
      utm_campaign: PARAMS.utmCampaign,
      mode: getLiveState().mode,
    })
  }, [])

  function handleDonated(d) {
    setDonation(d)
    setMyUni(d.slug)
    // Schermata «La tua parte è in campo» al posto del modulo
    requestAnimationFrame(() => {
      smoothScrollTo(CONFIG.anchors.dona)
      document.getElementById('thanks-title')?.focus({ preventScroll: true })
    })
  }

  return (
    <>
      <a className="skip-link" href={`#${CONFIG.anchors.dona}`}>Vai alla donazione</a>
      <Hero />
      <main>
        <PolioStatus />
        <Leaderboard myUni={myUni} myDonation={donation} />
        <ListAgent result={listResult} onResult={setListResult} />
        <Reward />
        <Donate uni={myUni} onUniChange={setMyUni} donation={donation} onDonated={handleDonated} listResult={listResult} />
        <LabSection defaultUni={myUni} />
      </main>
      <Footer />
      <StickyCta hasThanks={!!donation} />
      {PARAMS.admin && <AdminPanel />}
    </>
  )
}
