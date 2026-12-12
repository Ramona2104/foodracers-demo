import { useState } from 'react'
import { CONFIG, formatInt } from '../config'
import { track } from '../lib/track'
import { submitLabSignup } from '../live/store'
import { LogoPlaceholder } from './Hero'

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

// --- Lab: «Questa la chiudiamo noi. La prossima la scegliamo insieme.» (id="lab") ---

const VOTE_KEY = 'unavinta:vote'
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function LogoSlot({ srcs, alt, tile = 'white' }) {
  const [i, setI] = useState(0)
  const isPlaceholder = i >= srcs.length || srcs[i].endsWith('.svg')
  return (
    <span className={`logo-tile logo-tile-${isPlaceholder ? 'none' : tile}`}>
      {i >= srcs.length ? (
        <span className="logo-slot logo-slot-text">{alt}</span>
      ) : (
        <img className="logo-slot" src={srcs[i]} alt={alt} height="88" loading="lazy" onError={() => setI(i + 1)} />
      )}
    </span>
  )
}

function CauseVote() {
  const L = CONFIG.lab
  const [choice, setChoice] = useState(null)
  const [voted, setVoted] = useState(() => {
    try { return localStorage.getItem(VOTE_KEY) } catch { return null }
  })

  function vote(e) {
    e.preventDefault()
    if (!choice) return
    setVoted(choice)
    try { localStorage.setItem(VOTE_KEY, choice) } catch { /* */ }
    track('vote_cast', { cause: choice })
  }

  const totals = L.causes.map((c) => ({ ...c, votes: c.baseVotes + (voted === c.id ? 1 : 0) }))
  const sum = totals.reduce((s, c) => s + c.votes, 0)

  if (!voted) {
    return (
      <form onSubmit={vote} className="vote-form">
        <fieldset>
          <legend className="panel-title">{L.voteLabel}</legend>
          <div className="vote-options">
            {L.causes.map((c) => (
              <label key={c.id} className={`vote-option${choice === c.id ? ' is-on' : ''}`}>
                <input type="radio" name="cause" value={c.id} checked={choice === c.id} onChange={() => setChoice(c.id)} />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn btn-outline btn-block" disabled={!choice}>{L.voteButton}</button>
      </form>
    )
  }
  return (
    <div role="status">
      <h4 className="panel-title">{L.votedLabel}</h4>
      <ul className="results">
        {[...totals].sort((x, y) => y.votes - x.votes).map((c) => {
          const p = Math.round((c.votes * 100) / sum)
          return (
            <li key={c.id} className={voted === c.id ? 'is-mine' : ''}>
              <div className="result-top">
                <span>{c.label}{voted === c.id && <span className="pill pill-azure">Il tuo voto</span>}</span>
                <strong>{p}%</strong>
              </div>
              <div className="bar bar-light" aria-hidden="true"><span style={{ width: `${p}%` }} /></div>
              <span className="sr-only">{formatInt(c.votes)} voti</span>
            </li>
          )
        })}
      </ul>
      <p className="small">{formatInt(sum)} voti · dati illustrativi</p>
    </div>
  )
}

function LabForm({ defaultUni }) {
  const L = CONFIG.lab
  const [form, setForm] = useState({ name: '', email: '', uni: defaultUni || '', battle: '', privacy: false })
  const [status, setStatus] = useState('idle') // idle | saving | done
  const [saved, setSaved] = useState(null)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!e.currentTarget.checkValidity() || !EMAIL_RE.test(form.email.trim())) { e.currentTarget.reportValidity(); return }
    setStatus('saving')
    try {
      const r = await submitLabSignup({ name: form.name, email: form.email, slug: form.uni, battle: form.battle })
      // KPI: solo l'ateneo, nessun dato personale nei log
      track('lab_signup', { ateneo: form.uni, with_battle: Boolean(form.battle.trim()), saved: r.saved })
      setSaved(r.saved)
      setStatus('done')
    } catch (err) {
      setStatus('idle')
      setError(err?.message === 'rate-limited' ? CONFIG.donate.rateLimited(err.wait) : L.errorSave)
    }
  }

  if (status === 'done') {
    return (
      <div role="status" className="signup-ok">
        <h3 className="panel-title">{L.success(form.name.trim().split(/\s+/)[0])}</h3>
        {saved === 'local' && <p className="small">{L.demoNote}</p>}
      </div>
    )
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  return (
    <form onSubmit={submit} noValidate className="lab-form">
      <h3 className="panel-title">{L.formTitle}</h3>
      <div className="field">
        <label htmlFor="lab-name" className="field-label">{L.nameLabel}</label>
        <input id="lab-name" className="input" required maxLength={80} autoComplete="given-name" value={form.name} onChange={set('name')} />
      </div>
      <div className="field">
        <label htmlFor="lab-email" className="field-label">{L.emailLabel}</label>
        <input id="lab-email" className="input" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
      </div>
      <div className="field">
        <label htmlFor="lab-uni" className="field-label">{L.uniLabel}</label>
        <select id="lab-uni" className="input select" required value={form.uni} onChange={set('uni')}>
          <option value="">{CONFIG.donate.uniPlaceholder}</option>
          {CONFIG.universities.map((u) => <option key={u.slug} value={u.slug}>{u.fullName}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="lab-battle" className="field-label">{L.battleLabel} <span className="optional">({L.battleOptional})</span></label>
        <textarea id="lab-battle" className="input textarea" rows={3} maxLength={300} value={form.battle} onChange={set('battle')} />
      </div>
      <div className="check">
        <input id="lab-privacy" type="checkbox" required checked={form.privacy} onChange={set('privacy')} />
        <label htmlFor="lab-privacy">
          {L.privacyLabel} <a href={CONFIG.privacyUrl} target="_blank" rel="noopener">{L.privacyLink}</a>
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-gold btn-block" disabled={status === 'saving'}>
        {status === 'saving' ? L.saving : L.submit}
      </button>
    </form>
  )
}

export function LabSection({ defaultUni }) {
  const L = CONFIG.lab
  return (
    <section className="section section-gray" id={CONFIG.anchors.lab} aria-labelledby="lab-title">
      <div className="container">
        <p className="lab-kicker">{L.kicker}</p>
        <p className="eyebrow">{L.eyebrow}</p>
        <h2 id="lab-title">{L.title}</h2>

        <div className="lab-logos">
          {L.logos.map((l) => <LogoSlot key={l.alt} {...l} />)}
        </div>
        {!L.rotaractConfirmed && <p className="status-note" role="note">{L.statusNote}</p>}

        <div className="lab-columns">
          {L.columns.map((c) => (
            <article key={c.title} className="card lab-col">
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>

        <p className="equation" aria-label={`${L.equation.join(' più ')} uguale ${L.equationResult}`}>
          {L.equation.map((t, i) => (
            <span key={t} aria-hidden="true">
              <span className="eq-term">{t}</span>
              <span className="eq-op">{i < L.equation.length - 1 ? '+' : '='}</span>
            </span>
          ))}
          <span className="eq-result" aria-hidden="true">{L.equationResult}</span>
        </p>

        <div className="lab-box">
          <div className="lab-box-media">
            <img src="/images/una-vinta-lab.jpg" alt={L.imageAlt} loading="lazy" width="1672" height="941" />
          </div>
          <div className="lab-box-body">
            <h3 className="lab-box-title">{L.boxTitle}</h3>
            <p>{L.boxBody}</p>
            <CauseVote />
          </div>
        </div>

        <div className="panel lab-form-panel">
          <LabForm defaultUni={defaultUni} />
        </div>

        <p className="lab-rotaract"><a className="btn-link" href={L.rotaractUrl}>{L.rotaractLabel}</a></p>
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
