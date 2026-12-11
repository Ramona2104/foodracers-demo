import { useEffect, useState } from 'react'
import { PARAMS } from './lib/params'
import { track } from './lib/track'
import { smoothScrollTo } from './lib/motion'
import { getLiveState } from './live/store'
import { Hero } from './components/Hero'
import { Leaderboard } from './components/Leaderboard'
import { WhyNow } from './components/WhyNow'
import { ListAgent } from './components/ListAgent'
import { Donate } from './components/Donate'
import { ThankYou } from './components/ThankYou'
import { NextCause, Reward, RotaryRole, Footer } from './components/Sections'
import { AdminPanel } from './components/AdminPanel'
import { StickyCta } from './components/StickyCta'

let landed = false

export default function App() {
  const [myUni, setMyUni] = useState(PARAMS.ateneo)
  const [listResult, setListResult] = useState(null)
  const [donation, setDonation] = useState(null)

  useEffect(() => {
    if (landed) return // StrictMode in sviluppo monta due volte
    landed = true
    track('qr_landing', {
      ateneo: PARAMS.ateneo,
      ateneo_param: PARAMS.ateneoRaw,
      utm_source: PARAMS.utmSource,
      utm_medium: PARAMS.utmMedium,
      utm_campaign: PARAMS.utmCampaign,
      mode: getLiveState().mode,
    })
  }, [])

  function handleDonated(d) {
    setDonation(d)
    setMyUni(d.slug)
    // Riporta l'utente alla classifica per vedere la sua barra salire
    requestAnimationFrame(() => smoothScrollTo('classifica'))
  }

  return (
    <>
      <a className="skip-link" href="#dona">Vai alla donazione</a>
      <Hero />
      <main>
        <Leaderboard myUni={myUni} myDonation={donation} />
        <WhyNow />
        <ListAgent result={listResult} onResult={setListResult} />
        <Donate uni={myUni} onUniChange={setMyUni} onDonated={handleDonated} />
        {donation && <ThankYou donation={donation} listResult={listResult} />}
        <Reward />
        <NextCause defaultUni={myUni} />
        <RotaryRole />
      </main>
      <Footer />
      <StickyCta hasThanks={!!donation} />
      {PARAMS.admin && <AdminPanel />}
    </>
  )
}
