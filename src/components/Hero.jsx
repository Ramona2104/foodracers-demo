import { useState } from 'react'
import { CONFIG, formatInt, formatPct } from '../config'
import { pctOf, rankUniversities, useLiveStore } from '../live/store'
import { ModePill } from './Leaderboard'
import { IconArrowDown } from './Icons'

/**
 * Loghi ufficiali dell'header/footer: si caricano se i file esistono in public/logos
 * (vedi CONFIG.campaign.officialLogos). Finché mancano resta il riquadro segnaposto.
 */
export function LogoPlaceholder({ className = '' }) {
  const logos = CONFIG.campaign.officialLogos
  const [ok, setOk] = useState(() => logos.map(() => null)) // null = in verifica, true/false = esito
  const allOk = ok.every((v) => v === true)
  const anyFailed = ok.some((v) => v === false)

  return (
    <>
      {!anyFailed && (
        <div className={`logo-row ${className}`} hidden={!allOk}>
          {logos.map((l, i) => (
            <img
              key={l.src}
              src={l.src}
              alt={l.alt}
              className="logo-official"
              onLoad={() => setOk((o) => o.map((v, j) => (j === i ? true : v)))}
              onError={() => setOk((o) => o.map((v, j) => (j === i ? false : v)))}
            />
          ))}
        </div>
      )}
      {!allOk && (
        <div className={`logo-placeholder ${className}`} role="img" aria-label={`Segnaposto: ${CONFIG.campaign.logoPlaceholder}`}>
          {CONFIG.campaign.logoPlaceholder}
        </div>
      )}
    </>
  )
}

/** Striscia live in fondo all'hero: il derby resta visibile al primo sguardo anche con la sezione polio in mezzo. */
function LiveStrip() {
  const L = CONFIG.leaderboard
  const { universities, mode, modeReason } = useLiveStore()
  const leader = rankUniversities(universities)[0]
  const total = universities.reduce((s, u) => s + u.donatedEur, 0) * CONFIG.match.multiplier
  const goal = universities.reduce((s, u) => s + u.goalEur, 0)
  return (
    <a className="live-strip" href={`#${CONFIG.anchors.derby}`}>
      <ModePill mode={mode} reason={modeReason} />
      <span className="live-strip-text">
        <strong>{L.title}</strong>
        <span>
          {leader && L.stripLeader(leader.name, formatPct(pctOf(leader)))} · {L.cityLabel} {formatPct((total * 100) / goal)}
          <span className="sr-only"> ({formatInt(total)} €)</span>
        </span>
      </span>
      <span className="live-strip-cta">{L.stripCta} <IconArrowDown /></span>
    </a>
  )
}

export function Hero() {
  const c = CONFIG.campaign
  return (
    <header className="hero" id="top">
      <img
        className="hero-img"
        src="/images/hero-studenti.jpg"
        alt="Studenti universitari che festeggiano insieme in un campus di Milano, con il Duomo sullo sfondo"
        fetchpriority="high"
      />
      <div className="hero-veil" aria-hidden="true" />
      <div className="container hero-inner">
        <div className="hero-top">
          <LogoPlaceholder />
          <span className="hero-brand">
            <strong>{c.name}</strong> · {c.tagline}
          </span>
        </div>
        <p className="badge-gold">{c.badge}</p>
        <h1>{c.claim}</h1>
        <p className="hero-sub">{c.subtitle}</p>
        <LiveStrip />
      </div>
    </header>
  )
}
