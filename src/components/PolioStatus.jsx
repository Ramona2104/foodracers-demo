import { useEffect, useRef, useState } from 'react'
import { CONFIG } from '../config'
import { prefersReducedMotion } from '../lib/motion'
import { ICONS } from './Icons'

/** Sezione «A che punto siamo» (id="polio"): destinazione degli annunci «Scopri di più». */
export function PolioStatus() {
  const P = CONFIG.polio
  const timelineRef = useRef(null)
  const [visible, setVisible] = useState(prefersReducedMotion)

  useEffect(() => {
    const el = timelineRef.current
    if (!el || visible || !('IntersectionObserver' in window)) { setVisible(true); return }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); io.disconnect() }
    }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [visible])

  return (
    <section className="section section-white polio" id={CONFIG.anchors.polio} aria-labelledby="polio-title">
      <div className="container">
        <p className="eyebrow">{P.eyebrow}</p>
        <h2 id="polio-title">{P.title}</h2>
        <p className="lead polio-what">{P.what}</p>

        <ol ref={timelineRef} className={`timeline${visible ? ' is-visible' : ''}`}>
          {P.timeline.map((t, i) => (
            <li key={t.year} className={`tl-item${i >= 2 ? ' tl-now' : ''}`} style={{ '--i': i }}>
              <span className="tl-dot" aria-hidden="true" />
              <span className="tl-year">{t.year}</span>
              <h3 className="tl-title">{t.title}</h3>
              <p className="tl-body">{t.body}</p>
            </li>
          ))}
        </ol>

        <h3 className="polio-subtitle">{P.hardTitle}</h3>
        <ul className="cards polio-cards">
          {P.hard.map((c) => {
            const Icon = ICONS[c.icon]
            return (
              <li key={c.title} className="card">
                <Icon className="card-icon" width={36} height={36} />
                <h4>{c.title}</h4>
                <p>{c.body}</p>
              </li>
            )
          })}
        </ul>

        <p className="polio-whyus"><strong>{P.whyUsLabel}:</strong> {P.whyUs}</p>

        <div className="match-box">
          <div className="match-text">
            <h3>{P.donationTitle}</h3>
            <p>{P.donationRule}</p>
          </div>
          <div className="match-visual" role="img" aria-label="1 euro donato più 2 euro della Gates Foundation uguale 3 euro per la polio">
            <span className="coin coin-you"><strong>1 €</strong><small>{P.matchVisual.you}</small></span>
            <span className="op" aria-hidden="true">+</span>
            <span className="coin coin-gates"><strong>2 €</strong><small>{P.matchVisual.gates}</small></span>
            <span className="op" aria-hidden="true">=</span>
            <span className="coin coin-total"><strong>3 €</strong><small>{P.matchVisual.total}</small></span>
          </div>
        </div>

        <div className="polio-ctas">
          <a className="btn btn-gold" href={`#${CONFIG.anchors.dona}`}>{P.cta}</a>
          <a className="btn-link btn-link-inline" href={`#${CONFIG.anchors.derby}`}>{P.ctaSecondary}</a>
        </div>

        <p className="sources">
          {P.sourcesLabel}:{' '}
          {P.sources.map((src, i) => (
            <span key={src.url}>
              <a href={src.url} target="_blank" rel="noopener noreferrer">{src.label}</a>
              {i < P.sources.length - 1 ? ', ' : '. '}
            </span>
          ))}
          {P.verified}
        </p>
      </div>
    </section>
  )
}
