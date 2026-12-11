import { useState } from 'react'
import { CONFIG, formatInt } from '../config'
import { track } from '../lib/track'
import { LogoPlaceholder } from './Hero'
import { IconFlag, IconNetwork, IconSkills } from './Icons'

// --- 7. Ricompensa ------------------------------------------------------------

export function Reward() {
  const R = CONFIG.reward
  return (
    <section className="section section-white" id="braccialetto" aria-labelledby="reward-title">
      <div className="container media-row media-row-reverse">
        <div className="media-img media-img-wide">
          <img src="/images/braccialetto.jpg" alt={R.imageAlt} loading="lazy" width="1536" height="1024" />
        </div>
        <div className="media-text">
          <p className="eyebrow">{R.eyebrow}</p>
          <h2 id="reward-title">{R.title}</h2>
          <p>{R.body}</p>
          <ol className="steps">
            {R.steps.map((s, i) => (
              <li key={s}><span className="step-num">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

// --- 8. La prossima la scegliamo insieme -------------------------------------

const VOTE_KEY = 'unavinta:vote'

export function NextCause({ defaultUni }) {
  const N = CONFIG.next
  const [choice, setChoice] = useState(null)
  const [voted, setVoted] = useState(() => {
    try { return localStorage.getItem(VOTE_KEY) } catch { return null }
  })
  const [form, setForm] = useState({ name: '', email: '', uni: defaultUni || '', privacy: false })
  const [signedUp, setSignedUp] = useState(null)

  function vote(e) {
    e.preventDefault()
    if (!choice) return
    setVoted(choice)
    try { localStorage.setItem(VOTE_KEY, choice) } catch { /* */ }
    track('vote_cast', { cause: choice })
  }

  const totals = N.causes.map((c) => ({ ...c, votes: c.baseVotes + (voted === c.id ? 1 : 0) }))
  const sum = totals.reduce((s, c) => s + c.votes, 0)

  function signup(e) {
    e.preventDefault()
    if (!e.currentTarget.checkValidity()) { e.currentTarget.reportValidity(); return }
    // Simulato: nessun dato personale salvato né inviato
    track('lab_signup', { ateneo: form.uni || null })
    setSignedUp(form.name.trim().split(' ')[0])
  }

  return (
    <section className="section section-gray" id="prossima" aria-labelledby="next-title">
      <div className="container">
        <div className="media-row">
          <div className="media-img media-img-wide">
            <img src="/images/una-vinta-lab.jpg" alt={N.imageAlt} loading="lazy" width="1672" height="941" />
          </div>
          <div className="media-text">
            <p className="eyebrow">{N.eyebrow}</p>
            <h2 id="next-title">{N.title}</h2>
            <p>{N.intro}</p>
          </div>
        </div>

        <div className="next-grid">
          <div className="panel">
            {!voted ? (
              <form onSubmit={vote}>
                <fieldset>
                  <legend className="panel-title">{N.voteLabel}</legend>
                  <div className="vote-options">
                    {N.causes.map((c) => (
                      <label key={c.id} className={`vote-option${choice === c.id ? ' is-on' : ''}`}>
                        <input type="radio" name="cause" value={c.id} checked={choice === c.id} onChange={() => setChoice(c.id)} />
                        <span>{c.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button type="submit" className="btn btn-gold btn-block" disabled={!choice}>{N.voteButton}</button>
              </form>
            ) : (
              <div role="status">
                <h3 className="panel-title">{N.votedLabel}</h3>
                <ul className="results">
                  {[...totals].sort((a, b) => b.votes - a.votes).map((c) => {
                    const pct = Math.round((c.votes * 100) / sum)
                    return (
                      <li key={c.id} className={voted === c.id ? 'is-mine' : ''}>
                        <div className="result-top">
                          <span>{c.label}{voted === c.id && <span className="pill pill-azure">Il tuo voto</span>}</span>
                          <strong>{pct}%</strong>
                        </div>
                        <div className="bar bar-light" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
                        <span className="sr-only">{formatInt(c.votes)} voti</span>
                      </li>
                    )
                  })}
                </ul>
                <p className="small">{formatInt(sum)} voti · dati illustrativi</p>
              </div>
            )}
          </div>

          <div className="panel">
            {signedUp ? (
              <div role="status" className="signup-ok">
                <h3 className="panel-title">{N.success(signedUp)}</h3>
                <p className="small">{N.simulatedNote}</p>
              </div>
            ) : (
              <form onSubmit={signup} noValidate>
                <h3 className="panel-title">{N.labTitle}</h3>
                <p className="small">{N.labBody}</p>
                <div className="field">
                  <label htmlFor="lab-name" className="field-label">{N.nameLabel}</label>
                  <input id="lab-name" className="input" required autoComplete="given-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="lab-email" className="field-label">{N.emailLabel}</label>
                  <input id="lab-email" className="input" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="lab-uni" className="field-label">{N.uniLabel}</label>
                  <select id="lab-uni" className="input select" required value={form.uni} onChange={(e) => setForm({ ...form, uni: e.target.value })}>
                    <option value="">{CONFIG.donate.uniPlaceholder}</option>
                    {CONFIG.universities.map((u) => <option key={u.slug} value={u.slug}>{u.fullName}</option>)}
                  </select>
                </div>
                <div className="check">
                  <input id="lab-privacy" type="checkbox" required checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} />
                  <label htmlFor="lab-privacy">
                    {N.privacyLabel} <a href="#informativa-privacy">{N.privacyLink}</a>
                  </label>
                </div>
                <button type="submit" className="btn btn-gold btn-block">{N.submit}</button>
                <p className="small">{N.simulatedNote}</p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

// --- 9. Il ruolo del Rotary ---------------------------------------------------

const ROTARY_ICONS = [IconSkills, IconNetwork, IconFlag]

export function RotaryRole() {
  const R = CONFIG.rotary
  return (
    <section className="section section-white" id="rotary" aria-labelledby="rotary-title">
      <div className="container">
        <p className="eyebrow">{R.eyebrow}</p>
        <h2 id="rotary-title" className="sr-only">{R.title}</h2>
        <p className="equation" aria-hidden="true">
          {R.equation.map((t, i) => (
            <span key={t}>
              <span className="eq-term">{t}</span>
              {i < R.equation.length - 1 ? <span className="eq-op">+</span> : <span className="eq-op">=</span>}
            </span>
          ))}
          <span className="eq-result">{R.result}</span>
        </p>
        <p className="lead">{R.intro}</p>
        <ul className="cards">
          {R.cards.map((c, i) => {
            const Icon = ROTARY_ICONS[i]
            return (
              <li key={c.title} className="card">
                <Icon className="card-icon" width={36} height={36} />
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </li>
            )
          })}
        </ul>
        <a className="btn btn-outline" href={R.rotaractUrl}>{R.rotaractLabel}</a>
      </div>
    </section>
  )
}

// --- 10. Footer ---------------------------------------------------------------

export function Footer() {
  const F = CONFIG.footer
  return (
    <footer className="footer">
      <div className="container">
        <LogoPlaceholder className="logo-placeholder-footer" />
        <p className="footer-brand"><strong>{CONFIG.campaign.name}</strong> · {CONFIG.campaign.tagline} · {CONFIG.campaign.hashtag}</p>
        <ul className="footer-notes">
          <li>{F.prototype}</li>
          <li>{F.production}</li>
          <li>{F.images}</li>
        </ul>
      </div>
    </footer>
  )
}
