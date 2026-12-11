import { CONFIG } from '../config'

const W = 1080
const H = 1920
const ROYAL = '#17458F'
const ROYAL_DARK = '#0B2A5C'
const GOLD = '#F7A81B'
const INK = '#1B3A78'

/**
 * Disegna la card per le Stories (1080×1920) e restituisce il canvas.
 * @param {{ items: Array<{text:string,state:string,tag?:string}>, uniName: string }} data
 */
export async function drawSocialCard({ items, uniName }) {
  await Promise.all([
    document.fonts?.load('700 60px Kalam'),
    document.fonts?.load('400 60px Kalam'),
    document.fonts?.load('800 80px "Open Sans"'),
    document.fonts?.load('700 40px "Open Sans"'),
  ].filter(Boolean)).catch(() => {})

  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')

  // Sfondo blu con leggero gradiente
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, ROYAL)
  g.addColorStop(1, ROYAL_DARK)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // Cerchi decorativi
  ctx.globalAlpha = 0.08
  ctx.fillStyle = '#00A2E0'
  ctx.beginPath(); ctx.arc(W - 60, 180, 320, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(80, H - 140, 260, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1

  // Intestazione
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 54px "Open Sans", sans-serif'
  ctx.fillText(CONFIG.campaign.name, 90, 170)
  ctx.fillStyle = GOLD
  ctx.font = '700 34px "Open Sans", sans-serif'
  ctx.fillText(CONFIG.campaign.tagline, 90, 222)

  // Foglio del quaderno
  const px = 90, py = 330, pw = W - 180, ph = 820
  ctx.save()
  ctx.translate(W / 2, py + ph / 2)
  ctx.rotate(-0.025)
  ctx.translate(-W / 2, -(py + ph / 2))
  ctx.shadowColor = 'rgba(0,0,0,0.35)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 18
  ctx.fillStyle = '#FBF8F0'
  ctx.fillRect(px, py, pw, ph)
  ctx.shadowColor = 'transparent'
  // righe
  ctx.strokeStyle = 'rgba(0,103,200,0.16)'
  ctx.lineWidth = 2
  for (let y = py + 150; y < py + ph - 30; y += 72) {
    ctx.beginPath(); ctx.moveTo(px + 30, y); ctx.lineTo(px + pw - 30, y); ctx.stroke()
  }
  // margine
  ctx.strokeStyle = 'rgba(23,69,143,0.35)'
  ctx.beginPath(); ctx.moveTo(px + 70, py); ctx.lineTo(px + 70, py + ph); ctx.stroke()

  ctx.fillStyle = INK
  ctx.font = '700 58px Kalam, cursive'
  ctx.fillText(CONFIG.agent.listTitle, px + 110, py + 110)

  const allItems = [...items, { text: CONFIG.thanks.cardMyPart(uniName), state: 'mine' }]
  let y = py + 240
  for (const it of allItems) {
    drawItem(ctx, it, px + 110, y, pw - 170)
    y += 150
  }
  ctx.restore()

  // Headline
  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 84px "Open Sans", sans-serif'
  wrap(ctx, CONFIG.thanks.cardHeadline, 90, 1350, W - 180, 100)

  ctx.fillStyle = GOLD
  ctx.font = '700 52px "Open Sans", sans-serif'
  ctx.fillText(`Per ${uniName}`, 90, 1580)

  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.font = '400 36px "Open Sans", sans-serif'
  ctx.fillText(`${CONFIG.match.short} · ${CONFIG.campaign.badge}`, 90, 1646)

  ctx.fillStyle = GOLD
  ctx.font = '800 64px "Open Sans", sans-serif'
  ctx.fillText(CONFIG.campaign.hashtag, 90, 1820)

  return c
}

function drawItem(ctx, it, x, y, maxW) {
  const box = 52
  const bx = x, by = y - box + 8
  ctx.lineWidth = 5
  ctx.strokeStyle = INK
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeRect(bx, by, box, box)

  if (it.state === 'done' || it.state === 'mine') {
    ctx.strokeStyle = GOLD
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(bx + 8, by + 26)
    ctx.lineTo(bx + 22, by + 42)
    ctx.lineTo(bx + 58, by - 8)
    ctx.stroke()
  }

  ctx.fillStyle = INK
  ctx.font = `${it.state === 'mine' ? 700 : 400} 54px Kalam, cursive`
  const tx = x + box + 30
  const text = fit(ctx, it.text, maxW - box - 30 - (it.tag ? 230 : 0))
  ctx.fillText(text, tx, y)
  const textW = ctx.measureText(text).width

  if (it.state === 'almost') {
    // Riga di penna oro che si ferma poco prima della fine: non è ancora chiusa
    ctx.strokeStyle = GOLD
    ctx.globalAlpha = 0.9
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(tx - 6, y - 18)
    ctx.quadraticCurveTo(tx + textW * 0.5, y - 24, tx + textW * 0.9, y - 16)
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  if (it.tag) {
    ctx.font = '400 38px Kalam, cursive'
    ctx.fillStyle = it.state === 'almost' ? '#B87500' : '#0067C8'
    ctx.fillText(`« ${it.tag} »`, tx + textW + 24, y)
  }
}

function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text
  let t = text
  while (t.length > 3 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1)
  return `${t.trim()}…`
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ')
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y)
      line = w
      y += lh
    } else line = test
  }
  ctx.fillText(line, x, y)
}

export function canvasToBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
