import { useEffect, useRef, useState } from 'react'
import { CONFIG } from '../config'
import { generatePersonalList } from '../lib/personalList'
import { prefersReducedMotion, smoothScrollTo } from '../lib/motion'
import { track } from '../lib/track'

export function HandList({ items, animate = true }) {
  return (
    <ul className={`hand-list${animate ? ' is-animated' : ''}`}>
      {items.map((it, i) => (
        <li key={i} className={`hand-item is-${it.state}`} style={{ '--d': `${i * 450}ms` }}>
          <span className="hand-box" aria-hidden="true">
            {(it.state === 'done' || it.state === 'mine') && (
              <svg viewBox="0 0 40 40"><path d="M7 21l8 9L36 4" /></svg>
            )}
          </span>
          <span className="sr-only">
            {it.state === 'done' ? 'Fatto: ' : it.state === 'next' ? 'Da fare: ' : it.state === 'almost' ? 'Quasi fatto: ' : ''}
          </span>
          <span className="hand-text">{it.text}</span>
          {it.tag && <span className="hand-tag">«{it.tag}»</span>}
        </li>
      ))}
    </ul>
  )
}

export function ListAgent({ result, onResult }) {
  const A = CONFIG.agent
  const qs = A.questions
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({ won: '', problem: null, skill: null })
  const [custom, setCustom] = useState({ problem: '', skill: '' })
  const [loading, setLoading] = useState(false)
  const headingRef = useRef(null)
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    headingRef.current?.focus()
  }, [step, result])

  const q = qs[step]
  const value = answers[q.id]
  const isValid =
    q.type === 'text'
      ? value.trim().length > 1
      : value && (value.id !== 'altro' || custom[q.id].trim().length > 1)

  const choose = (qid, opt) => setAnswers((a) => ({ ...a, [qid]: opt }))

  async function next(e) {
    e?.preventDefault()
    if (!isValid) return
    if (step < qs.length - 1) { setStep(step + 1); return }
    setLoading(true)
    const final = {
      won: answers.won,
      problem: answers.problem.id === 'altro' ? { id: 'altro', label: custom.problem } : answers.problem,
      skill: answers.skill.id === 'altro' ? { id: 'altro', label: custom.skill } : answers.skill,
    }
    const [list] = await Promise.all([
      generatePersonalList(final),
      new Promise((r) => setTimeout(r, prefersReducedMotion() ? 0 : 900)),
    ])
    setLoading(false)
    onResult(list)
    track('list_generated', { problem: final.problem.id, skill: final.skill.id })
  }

  function restart() {
    onResult(null)
    setStep(0)
  }

  return (
    <section className="section section-gray" id="la-tua-lista" aria-labelledby="agent-title">
      <div className="container agent-layout">
        <div className="agent-intro">
          <p className="eyebrow">{A.eyebrow}</p>
          <h2 id="agent-title">{A.title}</h2>
          <p>{A.intro}</p>
          <img className="agent-photo" src="/images/lista-quaderno.jpg" alt={A.imageAlt} loading="lazy" width="941" height="1672" />
        </div>

        <div className="agent-card">
          {result ? (
            <div className="agent-result">
              <div className="notebook">
                <h3 className="hand-title" tabIndex={-1} ref={headingRef}>{A.listTitle}</h3>
                <HandList items={result.items} />
              </div>
              <div className="agent-sentences">
                {result.sentences.map((s) => <p key={s}>{s}</p>)}
              </div>
              <button type="button" className="btn btn-gold btn-block" onClick={() => smoothScrollTo('dona')}>
                {A.cta}
              </button>
              <button type="button" className="btn-link" onClick={restart}>{A.restart}</button>
            </div>
          ) : loading ? (
            <div className="agent-loading" role="status">
              <span className="pen-dots" aria-hidden="true"><i /><i /><i /></span>
              {A.writing}
            </div>
          ) : (
            <form onSubmit={next} noValidate>
              <div className="progress">
                <div className="progress-label">
                  <span>{A.stepLabel(step + 1, qs.length)}</span>
                </div>
                <div
                  className="progress-bar"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={qs.length}
                  aria-valuenow={step + 1}
                  aria-label={A.stepLabel(step + 1, qs.length)}
                >
                  <span style={{ width: `${((step + 1) / qs.length) * 100}%` }} />
                </div>
              </div>

              {q.type === 'text' ? (
                <div className="q">
                  <h3 className="q-title" tabIndex={-1} ref={headingRef}>
                    <label htmlFor="q-won">{q.label}</label>
                  </h3>
                  <input
                    id="q-won"
                    className="input"
                    type="text"
                    maxLength={60}
                    autoComplete="off"
                    placeholder={q.placeholder}
                    value={answers.won}
                    onChange={(e) => setAnswers((a) => ({ ...a, won: e.target.value }))}
                  />
                  <div className="chips" role="group" aria-label="Suggerimenti">
                    {q.suggestions.map((s) => (
                      <button key={s} type="button" className="chip" onClick={() => setAnswers((a) => ({ ...a, won: s }))}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <fieldset className="q">
                  <legend className="q-title">
                    <span tabIndex={-1} ref={headingRef}>{q.label}</span>
                  </legend>
                  <div className="chips">
                    {[...q.options, { id: 'altro', label: A.otherLabel }].map((o) => (
                      <label key={o.id} className={`chip chip-radio${value?.id === o.id ? ' is-on' : ''}`}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={o.id}
                          checked={value?.id === o.id}
                          onChange={() => choose(q.id, o)}
                        />
                        {o.label}
                      </label>
                    ))}
                  </div>
                  {value?.id === 'altro' && (
                    <div className="q-other">
                      <label htmlFor={`q-${q.id}-other`} className="sr-only">{A.otherLabel}</label>
                      <input
                        id={`q-${q.id}-other`}
                        className="input"
                        type="text"
                        maxLength={40}
                        autoFocus
                        value={custom[q.id]}
                        onChange={(e) => setCustom((c) => ({ ...c, [q.id]: e.target.value }))}
                      />
                    </div>
                  )}
                </fieldset>
              )}

              <div className="q-nav">
                {step > 0 && (
                  <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}>{A.back}</button>
                )}
                <button type="submit" className="btn btn-gold" disabled={!isValid}>
                  {step < qs.length - 1 ? A.next : A.generate}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
