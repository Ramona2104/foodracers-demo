import { useEffect, useState } from 'react'
import { CONFIG } from '../config'
import { smoothScrollTo } from '../lib/motion'

/** CTA fissa in basso su mobile: compare dopo l'hero, sparisce vicino a donazione e ringraziamento. */
export function StickyCta({ hasThanks }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const seen = new Map()
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.id, e.isIntersecting))
      const heroVisible = seen.get('top')
      const blocking = seen.get('dona') || seen.get('grazie')
      setShow(!heroVisible && !blocking)
    }, { threshold: 0 })
    ;['top', 'dona', 'grazie'].forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [hasThanks]) // #grazie compare dopo la donazione

  return (
    <div className={`sticky-cta${show ? ' is-visible' : ''}`} aria-hidden={!show}>
      <button type="button" className="btn btn-gold btn-block" tabIndex={show ? 0 : -1} onClick={() => smoothScrollTo('dona')}>
        {CONFIG.stickyCta} · {CONFIG.match.short}
      </button>
    </div>
  )
}
