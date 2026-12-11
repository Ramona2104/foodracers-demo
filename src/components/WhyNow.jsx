import { CONFIG } from '../config'
import { ICONS } from './Icons'

export function WhyNow() {
  const w = CONFIG.whyNow
  return (
    <section className="section section-white" id="perche-ora" aria-labelledby="why-title">
      <div className="container">
        <h2 id="why-title" className="eyebrow why-title">{w.eyebrow}</h2>
        <ul className="stats">
          {w.stats.map((s) => {
            const Icon = ICONS[s.icon]
            return (
              <li key={s.value} className="stat">
                <Icon className="stat-icon" width={44} height={44} />
                <strong className="stat-value">{s.value}</strong>
                <span className="stat-label">{s.label}</span>
              </li>
            )
          })}
        </ul>

        <div className="media-row">
          <div className="media-img">
            <img src="/images/postit.jpg" alt={w.imageAlt} loading="lazy" width="941" height="1672" />
          </div>
          <div className="media-text">
            <h3 className="media-title">{w.title}</h3>
            {w.body.map((p) => <p key={p}>{p}</p>)}
          </div>
        </div>
      </div>
    </section>
  )
}
