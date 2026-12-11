import { CONFIG } from '../config'

export function LogoPlaceholder({ className = '' }) {
  return (
    <div className={`logo-placeholder ${className}`} role="img" aria-label={`Segnaposto: ${CONFIG.campaign.logoPlaceholder}`}>
      {CONFIG.campaign.logoPlaceholder}
    </div>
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
      </div>
    </header>
  )
}
