import { useEffect, useState } from 'react'
import { CONFIG, formatEur } from '../config'
import { canvasToBlob, drawSocialCard } from '../lib/socialCard'
import { track } from '../lib/track'
import { IconDownload, IconShare } from './Icons'

export function defaultListItems() {
  const A = CONFIG.agent
  return [
    { text: CONFIG.thanks.defaultWon, state: 'done' },
    { text: CONFIG.thanks.defaultProblem, state: 'next', tag: A.tagNext },
    { text: A.polioItem, state: 'almost', tag: A.tagAlmost },
  ]
}

export function ThankYou({ donation, listResult }) {
  const T = CONFIG.thanks
  const [url, setUrl] = useState(null)
  const [blob, setBlob] = useState(null)
  const [copied, setCopied] = useState(false)
  const canShare = typeof navigator !== 'undefined' && !!navigator.share

  useEffect(() => {
    let alive = true
    let objectUrl
    ;(async () => {
      const canvas = await drawSocialCard({ items: listResult?.items || defaultListItems(), uniName: donation.name })
      const b = await canvasToBlob(canvas)
      if (!alive || !b) return
      objectUrl = URL.createObjectURL(b)
      setBlob(b)
      setUrl(objectUrl)
    })()
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [donation, listResult])

  const fileName = `una-vinta-${donation.slug}.png`

  async function share() {
    const shareUrl = `${location.origin}${location.pathname}?ateneo=${donation.slug}&utm_source=share`
    try {
      const file = blob ? new File([blob], fileName, { type: 'image/png' }) : null
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${T.shareText} ${shareUrl}` })
      } else {
        await navigator.share({ title: CONFIG.campaign.name, text: T.shareText, url: shareUrl })
      }
      track('card_shared', { ateneo: donation.slug })
    } catch { /* annullato dall'utente */ }
  }

  async function copyLink() {
    const shareUrl = `${location.origin}${location.pathname}?ateneo=${donation.slug}&utm_source=share`
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* */ }
  }

  return (
    <section className="section section-blue thanks" id="grazie" aria-labelledby="thanks-title">
      <div className="container thanks-layout">
        <div className="thanks-text">
          <p className="eyebrow eyebrow-light">{T.eyebrow}</p>
          <h2 id="thanks-title">{T.title}</h2>
          <p>{T.body(formatEur(donation.amountEur), formatEur(donation.amountEur * CONFIG.match.multiplier), donation.name)}</p>
          <div className="thanks-actions">
            <a
              className={`btn btn-gold${url ? '' : ' is-disabled'}`}
              href={url || undefined}
              download={fileName}
              aria-disabled={!url}
              onClick={() => url && track('card_downloaded', { ateneo: donation.slug })}
            >
              <IconDownload /> {T.download}
            </a>
            {canShare ? (
              <button type="button" className="btn btn-outline-light" onClick={share}><IconShare /> {T.share}</button>
            ) : (
              <button type="button" className="btn btn-outline-light" onClick={copyLink}>
                <IconShare /> {copied ? T.copied : T.copyLink}
              </button>
            )}
          </div>
          {donation.saved === 'local' && <p className="thanks-mode">{CONFIG.donate.savedDemo}</p>}
        </div>
        <div className="card-preview">
          {url ? <img src={url} alt={T.cardAlt} width="1080" height="1920" /> : <div className="card-skeleton" aria-hidden="true" />}
        </div>
      </div>
    </section>
  )
}
