import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CONFIG, formatEur, formatInt, formatPct } from '../config'
import { onDerbyEvent, pctOf, rankUniversities, useLiveStore } from '../live/store'
import { AnimatedNumber, prefersReducedMotion, smoothScrollTo, timeAgo, useNow } from '../lib/motion'
import { IconArrowDown } from './Icons'

const M = () => CONFIG.match.multiplier

export function ModePill({ mode, reason }) {
  const L = CONFIG.leaderboard
  const label = mode === 'live' ? L.liveLabel : mode === 'demo' ? L.demoLabel : L.connectingLabel
  return (
    <span className={`mode-pill mode-${mode}`} title={reason}>
      <span className="mode-dot" aria-hidden="true" />
      {label}
      <span className="sr-only">{reason ? ` – ${reason}` : ''}</span>
    </span>
  )
}

function UniName({ u }) {
  const [failed, setFailed] = useState(false)
  if (u.logo && !failed) {
    return <img className="uni-logo" src={u.logo} alt={u.name} onError={() => setFailed(true)} />
  }
  return <span className="uni-name">{u.name}</span>
}

/** Animazione FLIP: quando l'ordine cambia, ogni riga scivola dalla vecchia alla nuova posizione. */
function useFlip(order) {
  const refs = useRef(new Map())
  const prevTops = useRef(new Map())
  const prevOrder = useRef(order)
  useLayoutEffect(() => {
    const changed = prevOrder.current !== order
    refs.current.forEach((el, key) => {
      if (!el) return
      const top = el.offsetTop
      const before = prevTops.current.get(key)
      if (changed && before != null && before !== top && !prefersReducedMotion()) {
        el.animate(
          [{ transform: `translateY(${before - top}px)` }, { transform: 'translateY(0)' }],
          { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' },
        )
      }
      prevTops.current.set(key, top)
    })
    prevOrder.current = order
  })
  return (key) => (el) => {
    if (el) refs.current.set(key, el)
    else refs.current.delete(key)
  }
}

export function Leaderboard({ myUni, myDonation }) {
  const L = CONFIG.leaderboard
  const { universities, recent, mode, modeReason } = useLiveStore()
  const ranked = useMemo(() => rankUniversities(universities), [universities])
  const order = ranked.map((u) => u.slug).join(',')
  const setRef = useFlip(order)
  const leader = ranked[0]?.slug

  const [flashes, setFlashes] = useState({})
  const [toasts, setToasts] = useState([])
  const [announcement, setAnnouncement] = useState('')
  const sectionRef = useRef(null)
  const visibleRef = useRef(true)
  const pending = useRef([])
  const announceTimer = useRef(null)

  // Toast solo quando la classifica è (almeno in parte) visibile, o se la donazione è tua
  useEffect(() => {
    const el = sectionRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => { visibleRef.current = e.isIntersecting }, { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const nameOf = (slug) => CONFIG.universities.find((u) => u.slug === slug)?.name || slug
    return onDerbyEvent((e) => {
      setFlashes((f) => ({ ...f, [e.slug]: e.id }))
      const isSupporter = e.kind === 'supporter'
      const counted = formatEur(Number(e.amountEur || 0) * M())
      if (visibleRef.current || e.source === 'self') {
        const toast = isSupporter
          ? { id: e.id, text: CONFIG.leaderboard.toastSupporter(nameOf(e.slug)), self: e.source === 'self' }
          : { id: e.id, amount: `+${counted}`, uni: nameOf(e.slug), self: e.source === 'self' }
        setToasts((t) => [toast, ...t].slice(0, 3))
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.id)), 3400)
      }
      // Annunci per screen reader, raggruppati
      const msg = isSupporter ? CONFIG.leaderboard.toastSupporter(nameOf(e.slug)) : `+${counted} per ${nameOf(e.slug)}`
      pending.current.push(`${msg}.${e.leaderChanged ? ` ${nameOf(e.leader)} passa in testa.` : ''}`)
      if (!announceTimer.current) {
        announceTimer.current = setTimeout(() => {
          setAnnouncement(pending.current.slice(-3).join(' '))
          pending.current = []
          announceTimer.current = null
        }, 1500)
      }
    })
  }, [])

  useEffect(() => () => clearTimeout(announceTimer.current), [])

  const estimate = CONFIG.derbySource !== 'confermate'
  const donated = universities.reduce((s, u) => s + u.donatedEur, 0)
  const fans = universities.reduce((s, u) => s + u.supporters, 0)
  const total = donated * M()
  const goal = universities.reduce((s, u) => s + u.goalEur, 0)
  const cityPct = (total * 100) / goal
  const doses = Math.floor(total / CONFIG.doseCostEur)
  const dosesGoal = Math.floor(goal / CONFIG.doseCostEur)

  return (
    <section className="lb" id="classifica" ref={sectionRef} aria-labelledby="lb-title">
      <div className="container">
        <div className="lb-head">
          <p className="eyebrow eyebrow-light">{L.eyebrow}</p>
          <div className="lb-title-row">
            <h2 id="lb-title">{L.title}</h2>
            <ModePill mode={mode} reason={modeReason} />
          </div>
        </div>

        {myDonation && (
          <div className="lb-mine-banner" role="status">
            <p>{L.afterDonation(formatEur(myDonation.amountEur * M()), myDonation.name)}</p>
            <button type="button" className="btn btn-gold btn-sm" onClick={() => smoothScrollTo('dona')}>
              {L.afterDonationCta} <IconArrowDown />
            </button>
          </div>
        )}

        <div className="lb-grid">
          <div className="city">
            <div className="city-top">
              <h3>{L.cityLabel}{estimate && <span className="pill pill-est">{L.estimateTag}</span>}</h3>
              <p className="city-pct-wrap">
                <strong className="city-pct"><AnimatedNumber value={cityPct} format={formatPct} /></strong>
                <span className="city-pct-label">{L.cityPctLabel}</span>
              </p>
            </div>
            <div className="bar bar-city" aria-hidden="true">
              <span style={{ width: `${Math.min(100, cityPct)}%` }} />
            </div>
            <p className="city-sub">
              <AnimatedNumber value={doses} format={(v) => L.dosesLabel(formatInt(v), formatInt(dosesGoal))} />
              {' · '}
              {L.supportersLabel(formatInt(fans))}
            </p>
          </div>

          <ol className="lb-list" aria-label="Classifica degli atenei">
            {ranked.map((u, i) => {
              const pct = pctOf(u)
              const isLeader = u.slug === leader
              const isMine = u.slug === myUni
              const flash = flashes[u.slug]
              return (
                <li
                  key={u.slug}
                  ref={setRef(u.slug)}
                  className={`lb-row${isLeader ? ' is-leader' : ''}${isMine ? ' is-mine' : ''}`}
                >
                  {flash && <span key={flash} className="lb-flash" aria-hidden="true" />}
                  <span className="lb-rank" aria-label={`Posizione ${i + 1}`}>{i + 1}</span>
                  <div className="lb-main">
                    <div className="lb-name-row">
                      <UniName u={u} />
                      {isLeader && <span className="pill pill-gold">{L.leaderLabel}</span>}
                      {isMine && <span className="pill pill-mine">{L.yourUniLabel}</span>}
                      <span className="lb-fans">{L.supportersLabel(formatInt(u.supporters))}</span>
                    </div>
                    <div className="bar" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                  <div className="lb-nums">
                    <strong className="lb-pct">
                      <AnimatedNumber value={pct} format={(v) => formatPct(v)} />
                    </strong>
                    <span className="lb-eur">
                      <AnimatedNumber value={u.donatedEur * M()} format={formatEur} />
                      {estimate && <span className="sr-only"> (stima)</span>}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>

          <Feed recent={recent} />

          <button type="button" className="btn btn-gold btn-block lb-cta" onClick={() => smoothScrollTo('dona')}>
            {L.cta}
          </button>
        </div>

        <p className="lb-note">{L.note}{estimate && <> {L.estimateNote}</>}</p>
        <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
      </div>

      <div className="toasts" aria-hidden="true">
        {toasts.map((t) => (
          <div key={t.id} className={`toast${t.self ? ' toast-self' : ''}`}>
            {t.text ? (
              <>{t.text} · {t.self ? 'sei tu' : 'adesso'}</>
            ) : (
              <><strong>{t.amount}</strong> per {t.uni} · {t.self ? 'la tua parte (stima)' : 'adesso'}</>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

function Feed({ recent }) {
  const L = CONFIG.leaderboard
  const now = useNow(1000)
  const nameOf = (slug) => CONFIG.universities.find((u) => u.slug === slug)?.name || slug
  return (
    <div className="feed">
      <h3 className="feed-title">{L.feedTitle}</h3>
      {recent.length === 0 ? (
        <p className="feed-empty">{L.feedEmpty}</p>
      ) : (
        <ul>
          {recent.map((r) => (
            <li key={r.id} className={r.source === 'self' ? 'is-self' : ''}>
              <span className="feed-dot" aria-hidden="true" />
              <span className="feed-uni">{nameOf(r.slug)}</span>
              <span className="feed-amt">{r.kind === 'supporter' ? L.feedSupporter : `+${formatEur(Number(r.amountEur || 0) * M())}`}</span>
              <span className="feed-time">{timeAgo(r.createdAt, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
