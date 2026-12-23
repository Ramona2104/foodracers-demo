import { useState } from 'react'
import { CONFIG, formatEur } from '../config'
import { PARAMS } from '../lib/params'
import { track } from '../lib/track'
import { addSupporter, rateLimitRemaining, recordIntent, useLiveStore } from '../live/store'
import { ThankYou } from './ThankYou'

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

// Anteprima aperta come file (doppio clic sull'HTML, senza server): niente pagina segnaposto da raggiungere
const IS_FILE = typeof window !== 'undefined' && window.location.protocol === 'file:'

/** Nella scheda già aperta scrive la pagina donazioni simulata (solo per l'anteprima da file). */
function writeSimulatedDonation(win, ref) {
  try {
    win.document.title = 'Pagina donazioni (simulata)'
    win.document.body.innerHTML = `<main style="font:16px/1.55 system-ui,sans-serif;max-width:560px;margin:32px auto;padding:24px;color:#1a1a1a">
      <p style="display:inline-block;background:#F7A81B;font-weight:700;padding:4px 10px;border-radius:999px;font-size:.8rem">PROTOTIPO</p>
      <h1 style="color:#17458F;font-size:1.5rem">Qui si aprirà la pagina donazioni ufficiale del Rotary</h1>
      <p>Nel prototipo nessun pagamento è reale e questa pagina non raccoglie dati.</p>
      <p>Codice di riferimento ricevuto: <code style="background:#eef3fa;padding:2px 6px;word-break:break-all">${ref}</code></p>
      <p>Puoi chiudere questa scheda e tornare alla landing.</p></main>`
  } catch { /* ignore */ }
}

export function buildDonationUrl(ref) {
  const u = new URL(CONFIG.donationUrl, IS_FILE ? 'https://anteprima.invalid' : window.location.origin)
  u.searchParams.set('ref', ref)
  return u.toString()
}

function UniTile({ u, checked, onChange }) {
  const [failed, setFailed] = useState(false)
  return (
    <label className={`uni-tile${checked ? ' is-on' : ''}`}>
      <input type="radio" name="dona-uni" value={u.slug} checked={checked} onChange={onChange} />
      {u.logo && !failed ? (
        <img src={u.logo} alt={u.name} onError={() => setFailed(true)} />
      ) : (
        <span className="uni-tile-name">{u.name}</span>
      )}
    </label>
  )
}

function PrivacyLink({ label }) {
  return <a href={CONFIG.privacyUrl} target="_blank" rel="noopener">{label}</a>
}

/** Blocco donazione (id="dona"): destinazione degli annunci «Dona ora». */
export function Donate({ uni, onUniChange, donation, onDonated, listResult }) {
  const D = CONFIG.donate
  const { universities } = useLiveStore()
  const [choice, setChoice] = useState(D.defaultAmount) // numero oppure 'altro'
  const [other, setOther] = useState('')
  const [email, setEmail] = useState('')
  const [optin, setOptin] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [showSupporter, setShowSupporter] = useState(false)

  const nameOf = (slug) => universities.find((u) => u.slug === slug)?.name || CONFIG.universities.find((u) => u.slug === slug)?.name
  const amount = choice === 'altro' ? Number(other) : choice
  const amountValid = Number.isInteger(amount) && amount >= D.minAmount && amount <= D.maxAmount

  if (donation) {
    return (
      <section className="section section-blue thanks" id={CONFIG.anchors.dona} aria-labelledby="thanks-title">
        <ThankYou donation={donation} listResult={listResult} />
      </section>
    )
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    const mail = email.trim()
    if (!uni) return setError(D.submitHintNoUni)
    if (!amountValid) return setError(D.errorAmount(D.minAmount, D.maxAmount))
    if (optin && !mail) return setError(D.errorOptinNoEmail)
    if (optin && !EMAIL_RE.test(mail)) return setError(D.errorEmail)
    const wait = rateLimitRemaining()
    if (wait > 0) return setError(D.rateLimited(wait))

    track('donation_started', { ateneo: uni, amount_eur: amount, optin, utm_source: PARAMS.utmSource })

    // La scheda si apre SUBITO (dentro il clic) per non essere bloccata dal browser;
    // l'indirizzo con il ref arriva appena l'intento è salvato.
    const win = window.open('', '_blank')
    if (win) {
      try {
        win.opener = null
        win.document.title = 'Pagina donazioni…'
        win.document.body.innerHTML = '<p style="font:16px system-ui;padding:24px;color:#17458F">Ti stiamo portando alla pagina donazioni del Rotary…</p>'
      } catch { /* ignore */ }
    }

    setSaving(true)
    try {
      const res = await recordIntent(uni, amount, {
        email: mail || null,
        optin,
        utmSource: PARAMS.utmSource,
        utmCampaign: PARAMS.utmCampaign,
      })
      const url = buildDonationUrl(res.id)
      if (win && !win.closed) {
        if (IS_FILE && !/^https?:/.test(CONFIG.donationUrl)) writeSimulatedDonation(win, res.id)
        else win.location.href = url
      }
      // «completed» lato landing: intento salvato e utente inviato al Rotary. La conferma vera arriva da confirmDonation (server).
      track('donation_completed', { ateneo: uni, amount_eur: amount, ref: res.id, saved: res.saved, redirected: Boolean(win), confirmed: false })
      onDonated({ slug: uni, name: nameOf(uni), amountEur: amount, ref: res.id, saved: res.saved, url, popupBlocked: !win })
    } catch (err) {
      if (win && !win.closed) win.close()
      setError(err?.message === 'rate-limited' ? D.rateLimited(err.wait) : D.errorSave)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="section section-white" id={CONFIG.anchors.dona} aria-labelledby="dona-title">
      <div className="container container-narrow">
        <p className="proto-banner" role="note"><strong>Prototipo:</strong> {D.prototypeBanner.replace('Prototipo: ', '')}</p>
        <p className="eyebrow">{D.eyebrow}</p>
        <h2 id="dona-title">{D.title}</h2>
        <p className="donate-intro">{D.intro}</p>

        <form className="donate-form" onSubmit={submit} noValidate>
          <fieldset className="field">
            <legend className="field-label"><span className="step-num">1</span>{D.step1}</legend>
            <div className="uni-tiles">
              {CONFIG.universities.map((u) => (
                <UniTile key={u.slug} u={u} checked={uni === u.slug} onChange={() => { onUniChange(u.slug); setError('') }} />
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field-label"><span className="step-num">2</span>{D.step2}</legend>
            <div className="amounts">
              {[...D.amounts, 'altro'].map((a) => (
                <label key={a} className={`amount${choice === a ? ' is-on' : ''}`}>
                  <input type="radio" name="amount" value={a} checked={choice === a} onChange={() => setChoice(a)} />
                  {a === 'altro' ? D.otherLabel : formatEur(a)}
                </label>
              ))}
            </div>
            {choice === 'altro' && (
              <div className="other-amount">
                <label htmlFor="dona-other">{D.otherInputLabel}</label>
                <div className="input-euro">
                  <input
                    id="dona-other"
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={D.minAmount}
                    max={D.maxAmount}
                    step="1"
                    autoFocus
                    value={other}
                    onChange={(e) => setOther(e.target.value)}
                  />
                  <span aria-hidden="true">€</span>
                </div>
              </div>
            )}
            <div className="multiplier" aria-live="polite">
              <p className="multiplier-line">
                <span className="m-from">{amountValid ? formatEur(amount) : '— €'}</span>
                <span className="m-arrow" aria-hidden="true"> → </span>
                <span className="sr-only"> diventano </span>
                <span className="m-to">{amountValid ? formatEur(amount * CONFIG.match.multiplier) : '— €'}</span>
              </p>
              <p className="multiplier-sub">{D.matchLine}</p>
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field-label">
              <span className="step-num">3</span>{D.step3} <span className="optional">({D.step3Optional})</span>
            </legend>
            <label htmlFor="dona-email" className="sr-only">{D.emailLabel}</label>
            <input
              id="dona-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder={D.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="check">
              <input id="dona-optin" type="checkbox" checked={optin} onChange={(e) => setOptin(e.target.checked)} />
              <label htmlFor="dona-optin">
                {D.optinLabel}. <PrivacyLink label={D.privacyLink} />
              </label>
            </div>
            {email.trim() && !optin && <p className="hint">{D.emailHint}</p>}
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="donate-submit">
            <button type="submit" className="btn btn-gold btn-block btn-lg" disabled={!uni || saving} aria-describedby="dona-submit-hint">
              {saving ? D.saving : D.submit}
            </button>
            <p id="dona-submit-hint" className="hint">{uni ? D.newTabNote : D.submitHintNoUni}</p>
          </div>
        </form>

        <div className="not-now">
          <button
            type="button"
            className="btn-link"
            aria-expanded={showSupporter}
            aria-controls="supporter-form"
            onClick={() => setShowSupporter((v) => !v)}
          >
            {D.notNow}
          </button>
          {showSupporter && <SupporterForm defaultUni={uni} />}
        </div>
      </div>
    </section>
  )
}

/** «Non ora? Gioca lo stesso»: tifoso con email e consenso obbligatori. */
function SupporterForm({ defaultUni }) {
  const D = CONFIG.donate
  const [uni, setUni] = useState(defaultUni || '')
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState('idle') // idle | saving | done | duplicate
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!e.currentTarget.checkValidity() || !EMAIL_RE.test(email.trim())) { e.currentTarget.reportValidity(); return }
    setStatus('saving')
    try {
      const r = await addSupporter(uni, email)
      track('supporter_signup', { ateneo: uni, saved: r.saved, duplicate: Boolean(r.duplicate) })
      setStatus(r.duplicate ? 'duplicate' : 'done')
    } catch (err) {
      setStatus('idle')
      setError(err?.message === 'rate-limited' ? D.rateLimited(err.wait) : D.errorSave)
    }
  }

  if (status === 'done' || status === 'duplicate') {
    return (
      <div id="supporter-form" className="supporter-box" role="status">
        <p className="supporter-done">{status === 'done' ? D.supporterDone : D.supporterDuplicate}</p>
      </div>
    )
  }

  return (
    <form id="supporter-form" className="supporter-box" onSubmit={submit} noValidate>
      <h3>{D.supporterTitle}</h3>
      <p className="small">{D.supporterBody}</p>
      <div className="field">
        <label htmlFor="sup-uni" className="field-label">{CONFIG.lab.uniLabel}</label>
        <select id="sup-uni" className="input select" required value={uni} onChange={(e) => setUni(e.target.value)}>
          <option value="">{D.uniPlaceholder}</option>
          {CONFIG.universities.map((u) => <option key={u.slug} value={u.slug}>{u.fullName}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="sup-email" className="field-label">{D.emailLabel}</label>
        <input id="sup-email" className="input" type="email" required autoComplete="email" placeholder={D.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="check">
        <input id="sup-consent" type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <label htmlFor="sup-consent">{D.supporterConsent}. <PrivacyLink label={D.privacyLink} /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-ghost btn-block" disabled={status === 'saving'}>
        {status === 'saving' ? D.saving : D.supporterSubmit}
      </button>
    </form>
  )
}
