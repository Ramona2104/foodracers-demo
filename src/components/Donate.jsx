import { useEffect, useRef, useState } from 'react'
import { CONFIG, formatEur } from '../config'
import { donate, rateLimitRemaining, useLiveStore } from '../live/store'
import { track } from '../lib/track'

export function Donate({ uni, onUniChange, onDonated }) {
  const D = CONFIG.donate
  const { universities } = useLiveStore()
  const [amount, setAmount] = useState(D.defaultAmount)
  const [error, setError] = useState('')
  const [method, setMethod] = useState(null) // metodo scelto → apre la finestra di conferma
  const [processing, setProcessing] = useState(false)
  const uniName = (slug) => universities.find((u) => u.slug === slug)?.name || CONFIG.universities.find((u) => u.slug === slug)?.name

  function startPayment(m) {
    setError('')
    if (!uni) { setError(D.errorUni); document.getElementById('dona-uni')?.focus(); return }
    const wait = rateLimitRemaining()
    if (wait > 0) { setError(D.rateLimited(wait)); return }
    track('donation_started', { ateneo: uni, amount_eur: amount, method: m.id })
    setMethod(m)
  }

  async function confirm() {
    setProcessing(true)
    try {
      // Piccola attesa per simulare il provider di pagamento
      await new Promise((r) => setTimeout(r, 700))
      const res = await donate(uni, amount)
      track('donation_completed', {
        ateneo: uni, amount_eur: amount, counted_eur: amount * CONFIG.match.multiplier, method: method.id, saved: res.saved,
      })
      setMethod(null)
      onDonated({ slug: uni, name: uniName(uni), amountEur: amount, saved: res.saved })
    } catch (err) {
      setMethod(null)
      setError(err?.message === 'rate-limited' ? D.rateLimited(err.wait) : 'Non siamo riusciti a registrare la donazione. Riprova tra qualche secondo.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <section className="section section-white" id="dona" aria-labelledby="dona-title">
      <div className="container container-narrow">
        <p className="proto-banner" role="note">
          <strong>Prototipo:</strong> {D.prototypeBanner.replace('Prototipo: ', '')}
        </p>
        <p className="eyebrow">{D.eyebrow}</p>
        <h2 id="dona-title">{D.title}</h2>

        <form className="donate-form" onSubmit={(e) => e.preventDefault()}>
          <div className="field">
            <label htmlFor="dona-uni" className="field-label"><span className="step-num">1</span>{D.uniLabel}</label>
            <select
              id="dona-uni"
              className="input select"
              value={uni || ''}
              onChange={(e) => onUniChange(e.target.value || null)}
              aria-invalid={error === D.errorUni}
            >
              <option value="">{D.uniPlaceholder}</option>
              {CONFIG.universities.map((u) => (
                <option key={u.slug} value={u.slug}>{u.fullName}</option>
              ))}
            </select>
          </div>

          <fieldset className="field">
            <legend className="field-label"><span className="step-num">2</span>{D.amountLabel}</legend>
            <div className="amounts">
              {D.amounts.map((a) => (
                <label key={a} className={`amount${amount === a ? ' is-on' : ''}`}>
                  <input type="radio" name="amount" value={a} checked={amount === a} onChange={() => setAmount(a)} />
                  {formatEur(a)}
                </label>
              ))}
            </div>
            <div className="multiplier" aria-live="polite">
              <p className="multiplier-line">
                {(() => {
                  const [pre, post] = D.multiplierLine('§A', '§B').split('§A')
                  const [mid, end] = post.split('§B')
                  return (
                    <>
                      {pre}<span className="m-from">{formatEur(amount)}</span>{mid}
                      <span className="m-to">{formatEur(amount * CONFIG.match.multiplier)}</span>{end}
                    </>
                  )
                })()}
              </p>
              <p className="multiplier-sub">{D.multiplierSub}</p>
            </div>
          </fieldset>

          <fieldset className="field">
            <legend className="field-label"><span className="step-num">3</span>{D.payLabel}</legend>
            <div className="pay-buttons">
              {D.payMethods.map((m) => (
                <button key={m.id} type="button" className={`btn btn-pay pay-${m.id}`} onClick={() => startPayment(m)}>
                  {m.label}
                  <span className="pay-sim">simulato</span>
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
      </div>

      {method && (
        <PayModal
          title={D.modalTitle}
          body={D.modalBody(formatEur(amount), uniName(uni), method.label)}
          method={method}
          processing={processing}
          onConfirm={confirm}
          onCancel={() => !processing && setMethod(null)}
        />
      )}
    </section>
  )
}

function PayModal({ title, body, method, processing, onConfirm, onCancel }) {
  const D = CONFIG.donate
  const confirmRef = useRef(null)
  const dialogRef = useRef(null)
  const cancelRef = useRef(onCancel)
  cancelRef.current = onCancel
  useEffect(() => {
    const prev = document.activeElement
    confirmRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') cancelRef.current()
      if (e.key === 'Tab') {
        // trappola del focus minima
        const f = dialogRef.current?.querySelectorAll('button:not([disabled])')
        if (!f?.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.({ preventScroll: true }) }
  }, [])

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-title"
        aria-describedby="pay-body"
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`modal-head pay-${method.id}`}>
          <span>{method.label}</span>
          <span className="pay-sim">simulato</span>
        </div>
        <div className="modal-body">
          <h3 id="pay-title">{title}</h3>
          <p id="pay-body">{body}</p>
          {processing ? (
            <p className="modal-processing" role="status"><span className="spinner" aria-hidden="true" />{D.processing}</p>
          ) : (
            <div className="modal-actions">
              <button type="button" ref={confirmRef} className="btn btn-gold btn-block" onClick={onConfirm}>{D.confirm}</button>
              <button type="button" className="btn btn-ghost btn-block" onClick={onCancel}>{D.cancel}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
