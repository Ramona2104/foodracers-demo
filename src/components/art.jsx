// Loghi dei ristoranti e illustrazioni dei piatti.
// Tutto è SVG originale disegnato nel codice: finisce dentro il file pubblicato,
// non carica nulla da internet e pesa pochi kB. Nessun marchio reale.
import { restaurantById } from '../lib/data.js'

/* ---------- Loghi dei ristoranti (inventati) ---------- */

const LOGOS = {
  // Trattoria Rossi: forchetta sopra la tovaglia a quadretti
  'trattoria-rossi': {
    bg: '#EB6565',
    tint: '#fde8e4',
    mark: (
      <>
        <path d="M17.5 8v6.5a6.5 6.5 0 0 0 13 0V8M22 8v6.5M26 8v6.5M24 21v8" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        {[0, 1, 2, 3, 4, 5].flatMap((c) =>
          [0, 1].map((r) => <rect key={`${c}-${r}`} x={9 + c * 5} y={32 + r * 5} width="5" height="5" fill="#fff" opacity={(c + r) % 2 ? 0.35 : 0.95} />),
        )}
      </>
    ),
  },
  // Bowl Lab: una ciotola con le bolle di un laboratorio
  'bowl-lab': {
    bg: '#54AFCE',
    tint: '#e1f1f7',
    mark: (
      <>
        <path d="M8 24h32a16 16 0 0 1-32 0z" fill="#fff" />
        <rect x="17" y="38.5" width="14" height="3" rx="1.5" fill="#fff" />
        <circle cx="17" cy="15" r="3.2" fill="#fff" />
        <circle cx="25.5" cy="9.5" r="2.3" fill="none" stroke="#fff" strokeWidth="1.8" />
        <circle cx="31.5" cy="16" r="3.8" fill="#fff" opacity=".85" />
      </>
    ),
  },
  // Osteria del Borgo: casa di pietra con la porta ad arco
  'osteria-del-borgo': {
    bg: '#E5B459',
    tint: '#fbefd6',
    mark: (
      <>
        <path d="M24 8.5 40 21.5V40H8V21.5z" fill="#5a3d12" />
        <path d="M19 40v-8a5 5 0 0 1 10 0v8z" fill="#E5B459" />
        <circle cx="24" cy="20" r="2.4" fill="#E5B459" />
      </>
    ),
  },
  // Verde Cucina: una foglia
  'verde-cucina': {
    bg: '#1f8a4c',
    tint: '#e4f3e8',
    mark: (
      <>
        <path d="M11 37C11 20 21.5 10.5 38 10.5 38 27 28 37 11 37z" fill="#fff" />
        <path d="M12.5 35.5 30 18M20 28h6M24.5 23.5v-5" stroke="#1f8a4c" strokeWidth="2.2" strokeLinecap="round" />
      </>
    ),
  },
  // Il Pescato: pesce sopra le onde
  'il-pescato': {
    bg: '#1c6f8f',
    tint: '#dcebf1',
    mark: (
      <>
        <path d="M7 20c6.5-8.5 18.5-8.5 25 0-6.5 8.5-18.5 8.5-25 0z" fill="#fff" />
        <path d="M31 20l10-6.5v13z" fill="#fff" />
        <circle cx="13.5" cy="18.8" r="1.7" fill="#1c6f8f" />
        <path d="M7 35c3-3.2 5.5-3.2 8.5 0s5.5 3.2 8.5 0 5.5-3.2 8.5 0 5.5 3.2 8.5 0" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </>
    ),
  },
}

export function RestaurantLogo({ id, size = 40, className = '' }) {
  const l = LOGOS[id]
  if (!l) return null
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={`shrink-0 ${className}`} role="img" aria-label={`Logo ${restaurantById[id]?.name ?? ''}`}>
      <rect width="48" height="48" rx="14" fill={l.bg} />
      {l.mark}
    </svg>
  )
}

/* ---------- Illustrazioni dei piatti ---------- */
// Stile unico: piatto o ciotola visti dall'alto, su un riquadro tinto col colore del ristorante.
// Le posizioni "casuali" vengono da un generatore con seme fisso: ogni piatto è sempre uguale.

const TAU = Math.PI * 2
const f = (n) => Math.round(n * 10) / 10

function rng(seed) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function painter(seed) {
  const r = rng(seed)
  const pt = (R, cx = 50, cy = 52) => {
    const a = r() * TAU
    const d = Math.sqrt(r()) * R
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]
  }
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  const pick = (arr) => arr[Math.floor(r() * arr.length)]

  return {
    r,
    pick,
    // forma morbida e irregolare (base del risotto, salse, zuppe)
    blob(R, fill, cx = 50, cy = 52, wobble = 0.12, n = 10) {
      const p = many(n, (i) => {
        const a = (i / n) * TAU
        const d = R * (1 - wobble + r() * wobble * 2)
        return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]
      })
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      let d = `M${mid(p[n - 1], p[0]).map(f).join(' ')}`
      p.forEach((q, i) => {
        const m = mid(q, p[(i + 1) % n])
        d += `Q${f(q[0])} ${f(q[1])} ${f(m[0])} ${f(m[1])}`
      })
      return <path d={d + 'Z'} fill={fill} />
    },
    dots(n, R, size, fill, { cx, cy, stroke, sw = 1 } = {}) {
      return many(n, (i) => {
        const [x, y] = pt(R, cx, cy)
        return <circle key={i} cx={f(x)} cy={f(y)} r={f(size * (0.8 + r() * 0.4))} fill={fill} stroke={stroke} strokeWidth={stroke ? sw : undefined} />
      })
    },
    grains(n, R, fill, { cx, cy, len = 3.4, w = 1.7 } = {}) {
      return many(n, (i) => {
        const [x, y] = pt(R, cx, cy)
        return <ellipse key={i} cx={f(x)} cy={f(y)} rx={len / 2} ry={w / 2} fill={fill} transform={`rotate(${Math.round(r() * 180)} ${f(x)} ${f(y)})`} />
      })
    },
    // pasta: curve che si incrociano a nido
    strands(n, R, color, w, { cx = 50, cy = 52 } = {}) {
      return many(n, (i) => {
        const a = r() * TAU
        const b = a + Math.PI + (r() - 0.5) * 1.6
        const d1 = R * (0.55 + r() * 0.45)
        const d2 = R * (0.55 + r() * 0.45)
        const [x1, y1] = [cx + Math.cos(a) * d1, cy + Math.sin(a) * d1]
        const [x2, y2] = [cx + Math.cos(b) * d2, cy + Math.sin(b) * d2]
        const [qx, qy] = pt(R * 0.8, cx, cy)
        return <path key={i} d={`M${f(x1)} ${f(y1)}Q${f(qx)} ${f(qy)} ${f(x2)} ${f(y2)}`} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />
      })
    },
    leaves(n, R, colors, len, { cx, cy, jagged = false } = {}) {
      return many(n, (i) => {
        const [x, y] = pt(R, cx, cy)
        const l = len * (0.8 + r() * 0.4)
        const d = jagged
          ? `M0 0L${l * 0.25} ${-l * 0.22}L${l * 0.4} ${-l * 0.1}L${l * 0.6} ${-l * 0.25}L${l * 0.75} ${-l * 0.08}L${l} 0L${l * 0.7} ${l * 0.18}L${l * 0.5} ${l * 0.1}L${l * 0.3} ${l * 0.22}Z`
          : `M0 0Q${l / 2} ${-l * 0.42} ${l} 0Q${l / 2} ${l * 0.42} 0 0Z`
        return <path key={i} d={d} fill={pick(colors)} transform={`translate(${f(x)} ${f(y)}) rotate(${Math.round(r() * 360)})`} />
      })
    },
    cubes(n, R, s, fills, { cx, cy, stroke, rad = 1.3 } = {}) {
      return many(n, (i) => {
        const [x, y] = pt(R, cx, cy)
        const k = s * (0.85 + r() * 0.3)
        return (
          <rect key={i} x={f(x - k / 2)} y={f(y - k / 2)} width={f(k)} height={f(k)} rx={rad} fill={Array.isArray(fills) ? pick(fills) : fills}
            stroke={stroke} strokeWidth={stroke ? 0.8 : undefined} transform={`rotate(${Math.round(r() * 90)} ${f(x)} ${f(y)})`} />
        )
      })
    },
    shavings(n, R, fill, { cx, cy, s = 4 } = {}) {
      return many(n, (i) => {
        const [x, y] = pt(R, cx, cy)
        return <path key={i} d={`M0 0L${s} ${s * 0.3}L${s * 0.3} ${s * 0.9}Z`} fill={fill} transform={`translate(${f(x)} ${f(y)}) rotate(${Math.round(r() * 360)})`} />
      })
    },
    rings(n, R, size, outer, inner, { cx, cy } = {}) {
      return many(n, (i) => {
        const [x, y] = pt(R, cx, cy)
        const k = size * (0.85 + r() * 0.3)
        return (
          <g key={i}>
            <circle cx={f(x)} cy={f(y)} r={f(k)} fill={outer} />
            <circle cx={f(x)} cy={f(y)} r={f(k * 0.72)} fill={inner} />
          </g>
        )
      })
    },
  }
}

// Piatto piano, piatto fondo e ciotola
const Plate = () => (
  <>
    <circle cx="52" cy="55.5" r="39" fill="#000" opacity=".07" />
    <circle cx="50" cy="52" r="39" fill="#fff" />
    <circle cx="50" cy="52" r="30.5" fill="#f6f2ea" />
  </>
)
const Bowl = ({ rim, inner }) => (
  <>
    <circle cx="52" cy="55.5" r="39" fill="#000" opacity=".08" />
    <circle cx="50" cy="52" r="39" fill={rim} />
    <circle cx="50" cy="52" r="32" fill={inner} />
  </>
)
const Lemon = ({ x, y, rot = 0, color = '#F7D046', pith = '#FFF6C9' }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d="M-9 0a9 9 0 0 1 18 0z" fill={color} />
    <path d="M-6.8 0a6.8 6.8 0 0 1 13.6 0z" fill={pith} />
    <path d="M0 0V-6M0 0L-4.6-4.2M0 0L4.6-4.2" stroke={color} strokeWidth=".8" />
  </g>
)
const Avocado = ({ x, y, rot = 0, n = 5 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${i * 4.2} ${-i * 0.6}) rotate(${-8 + i * 4})`}>
        <path d="M0 -9C5 -9 6 9 0 9-2 9-2-9 0-9z" fill="#5E8C2F" />
        <path d="M0.6 -7.8C4.4 -7.8 5 7.8 0.6 7.8-0.8 7.8-0.8-7.8 0.6-7.8z" fill="#B7D86B" />
      </g>
    ))}
  </g>
)
const Sprig = ({ x, y, rot = 0, color = '#3F7D3A' }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} stroke={color} strokeWidth="1.3" strokeLinecap="round">
    <path d="M0 0H16" />
    {[2, 5, 8, 11, 14].map((t) => (
      <path key={t} d={`M${t} 0l2.2 -3M${t} 0l2.2 3`} />
    ))}
  </g>
)

// Ogni piatto restituisce una lista di livelli: DishArt li avvolge in <g key>, quindi qui le chiavi non servono.
/* eslint-disable react/jsx-key */
const DISHES = {
  /* Trattoria Rossi */
  tr1: (p) => [<Plate />, p.blob(25, '#EDB233'), p.grains(80, 22, '#F7D46A'), p.grains(30, 22, '#E59E1F'), p.shavings(6, 14, '#FFF2C4')],
  tr2: (p) => [
    <Plate />,
    p.leaves(9, 8, ['#86C35A', '#5E9E45', '#A9D47A'], 13, { cx: 63, cy: 56 }),
    <g transform="rotate(-22 42 50)">
      <ellipse cx="42" cy="50" rx="20" ry="14" fill="#C98A2E" />
      <ellipse cx="42" cy="49" rx="18.5" ry="12.5" fill="#E2A646" />
    </g>,
    p.dots(26, 13, 0.9, '#B87A24', { cx: 42, cy: 50 }),
    <Lemon x={60} y={72} rot={20} />,
  ],
  tr3: (p) => [<Plate />, p.strands(22, 24, '#F2C76A', 2.4), p.strands(8, 22, '#E7B24E', 2.4), p.blob(11, '#D8402B', 50, 50), p.dots(6, 7, 1.6, '#B8301F', { cx: 50, cy: 50 }), p.leaves(3, 4, ['#3C9A47', '#2F8A3C'], 9, { cx: 52, cy: 49 })],
  tr4: (p) => [
    <Bowl rim="#ffffff" inner="#D9773E" />,
    p.blob(30, '#E08A4E', 50, 52, 0.04),
    p.cubes(12, 22, 4.5, '#F08A24'),
    p.cubes(10, 22, 4.5, '#8BC34A'),
    p.cubes(10, 22, 4.5, '#F2D49B'),
    p.dots(10, 22, 2.2, '#8C4A3A'),
    p.leaves(3, 18, ['#4E9A3A'], 7),
  ],
  tr5: (p) => [
    <Plate />,
    p.rings(4, 9, 5.5, '#5F9B35', '#D9E8A8', { cx: 63, cy: 44 }),
    p.rings(3, 8, 5.5, '#4A2F5C', '#E8DDB5', { cx: 62, cy: 64 }),
    ...[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${28 + i * 7} ${40 + i * 3}) rotate(${12 + i * 4})`}>
        <rect width="9" height="24" rx="4" fill="#E2B272" />
        <path d="M1.5 6h6M1.5 12h6M1.5 18h6" stroke="#A8743A" strokeWidth="1.4" />
      </g>
    )),
    <path d="M44 76c4-2 8-2 12 0" stroke="#E5432B" strokeWidth="3.4" strokeLinecap="round" fill="none" />,
    <path d="M36 72c3-3 6-3 9-2" stroke="#F2B630" strokeWidth="3.4" strokeLinecap="round" fill="none" />,
    <Sprig x={58} y={30} rot={10} />,
  ],

  /* Bowl Lab */
  bl1: (p) => [
    <Bowl rim="#2F3A4A" inner="#FBF8F1" />,
    p.grains(40, 28, '#E9E3D6'),
    ...[0, 1, 2, 3, 4, 5].map((i) => (
      <g key={i} transform={`translate(${34 + (i % 3) * 8} ${34 + Math.floor(i / 3) * 8}) rotate(${(i * 23) % 40})`}>
        <rect x="-3.6" y="-3.6" width="7.2" height="7.2" rx="1.4" fill="#F08A5D" />
        <path d="M-3 -1L3 1.5M-3 1.5L3 3.5" stroke="#FFD9C4" strokeWidth=".9" />
      </g>
    )),
    <Avocado x={52} y={66} rot={-15} />,
    p.dots(9, 7, 2.1, '#7DBB4A', { cx: 67, cy: 42 }),
    p.dots(26, 26, 0.55, '#3A3A3A'),
    p.rings(5, 6, 1.6, '#5BA041', '#D9EFC2', { cx: 38, cy: 62 }),
  ],
  bl2: (p) => [
    <Bowl rim="#E7DFD2" inner="#E8D9B5" />,
    p.grains(50, 28, '#D9C79B'),
    p.blob(10, '#EBD3A2', 50, 50, 0.08),
    <path d="M45 50a5 5 0 1 0 6-4" stroke="#C9A66B" strokeWidth="1.2" fill="none" />,
    p.dots(9, 7, 2.6, '#E2B76A', { cx: 37, cy: 40, stroke: '#C9974A', sw: 0.5 }),
    ...[0, 1, 2, 3, 4].map((i) => <path key={`c${i}`} d={`M${60 + i * 2} ${33 + i * 2.5}l7 3`} stroke="#F08A24" strokeWidth="2.4" strokeLinecap="round" />),
    ...[0, 1, 2, 3, 4].map((i) => <path key={`k${i}`} d={`M${58 + i * 2.5} ${60 + i}q4 -3 7 1`} stroke="#7D3C7A" strokeWidth="2" strokeLinecap="round" fill="none" />),
    p.leaves(6, 7, ['#3E8E3A', '#56A447'], 10, { cx: 38, cy: 64 }),
    <Lemon x={50} y={76} rot={180} />,
  ],
  bl3: (p) => [
    <Bowl rim="#1F2A36" inner="#FBF8F1" />,
    p.grains(45, 28, '#E9E3D6'),
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const a = (i / 7) * TAU
      const x = 42 + Math.cos(a) * 9
      const y = 46 + Math.sin(a) * 9
      return (
        <g key={i} transform={`rotate(${i * 37} ${f(x)} ${f(y)})`}>
          <rect x={f(x - 4.5)} y={f(y - 3.5)} width="9" height="7" rx="2.5" fill="#A8582A" />
          <path d={`M${f(x - 2.5)} ${f(y - 1.5)}h4`} stroke="#D98A50" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )
    }),
    ...[[62, 62], [52, 70], [66, 48]].map(([x, y], i) => (
      <g key={`b${i}`}>
        <path d={`M${x} ${y}l-5 6`} stroke="#8DBF5A" strokeWidth="2.6" strokeLinecap="round" />
        {p.dots(6, 3.5, 2.4, '#3E8A32', { cx: x, cy: y })}
      </g>
    )),
    p.dots(28, 22, 0.6, '#FFF6E0', { cx: 44, cy: 48 }),
  ],
  bl4: (p) => [
    <Bowl rim="#2E4D3F" inner="#D8BF8F" />,
    p.grains(55, 28, '#C2A36B'),
    p.cubes(7, 9, 7, '#F5EBCB', { cx: 40, cy: 44, stroke: '#D9C99A' }),
    ...[0, 1, 2, 3].map((i) => <path key={i} d={`M${56 + i * 3} ${58 + i * 2}a4 4 0 0 1 8 0z`} fill="#6DA83F" />),
    p.dots(8, 7, 2.1, '#7DBB4A', { cx: 63, cy: 42 }),
    <Lemon x={42} y={68} rot={200} color="#7DB83A" pith="#DDF0B5" />,
    p.shavings(5, 6, '#F2C36B', { cx: 50, cy: 52, s: 3 }),
  ],
  bl5: (p) => [
    <Bowl rim="#ffffff" inner="#F3F6EC" />,
    p.rings(5, 18, 5.2, '#D9402E', '#F06A50'),
    p.rings(5, 18, 5, '#6AA84F', '#DDEFC2'),
    p.cubes(6, 18, 6.5, '#FFFFFF', { stroke: '#D6D6D6' }),
    p.rings(6, 20, 2.6, '#2F2A33', '#5B4E5E'),
    ...[0, 1, 2].map((i) => <path key={i} d={`M${38 + i * 9} ${66 - i * 3}a5 5 0 0 1 8 2`} stroke="#9B3B7A" strokeWidth="1.6" fill="none" />),
    p.dots(14, 20, 0.7, '#4E7D2E'),
  ],

  /* Osteria del Borgo */
  ob1: (p) => [<Plate />, p.strands(12, 24, '#EFC165', 6.5), p.strands(5, 22, '#E3AE4C', 6.5), p.blob(12, '#7A3B22', 50, 50, 0.16), p.dots(10, 9, 1.6, '#5C2A16', { cx: 50, cy: 50 }), p.shavings(6, 10, '#FFF2C4', { cx: 50, cy: 50 })],
  ob2: (p) => [
    <Bowl rim="#C9643A" inner="#9C6A38" />,
    p.blob(31, '#A9773F', 50, 52, 0.04),
    p.cubes(7, 20, 7, '#D9B072', { stroke: '#B98C4C' }),
    p.leaves(8, 22, ['#2F4A2E', '#3E5E3A'], 11),
    p.dots(12, 22, 2.2, '#F1E8D2'),
    <path d="M30 40q10 -6 20 0t20 0" stroke="#C9C23A" strokeWidth="1.4" fill="none" opacity=".9" />,
  ],
  ob3: (p) => [
    <Plate />,
    p.leaves(14, 10, ['#4E8F2E', '#3F7D2A', '#66A23F'], 13, { cx: 60, cy: 50, jagged: true }),
    ...[0, 1, 2, 3, 4].map((i) => (
      <g key={i} transform={`translate(${26 + i * 7.5} ${36 + i * 3}) rotate(18)`}>
        <rect width="7" height="26" rx="2.5" fill="#7A3E22" />
        <rect x="1.4" y="1.6" width="4.2" height="22.8" rx="1.8" fill="#C85A5A" />
      </g>
    )),
    p.shavings(9, 14, '#FFF0BE', { cx: 54, cy: 52, s: 5 }),
  ],
  ob4: (p) => [<Plate />, p.strands(18, 24, '#EAD7A2', 4.6), p.strands(8, 22, '#DCC388', 4.6), p.blob(14, '#FFF6DD', 50, 52, 0.2), p.dots(55, 22, 0.55, '#2B2B2B')],
  ob5: (p) => [
    <Bowl rim="#C9643A" inner="#A8743F" />,
    p.blob(31, '#B9864F', 50, 52, 0.04),
    p.grains(45, 26, '#E0BC7F', { len: 4.2, w: 2.2 }),
    p.dots(30, 25, 1.2, '#6E4A2E'),
    p.dots(10, 24, 2.4, '#E7C28A', { stroke: '#C99A5A', sw: 0.5 }),
    <Sprig x={40} y={46} rot={-20} color="#355E2E" />,
  ],

  /* Verde Cucina */
  vc1: (p) => [
    <Plate />,
    <path d="M21 52a29 29 0 0 1 58 0z" fill="#FFFFFF" />,
    p.grains(55, 13, '#EDE6D7', { cx: 50, cy: 38 }),
    <path d="M21 52a29 29 0 0 0 58 0z" fill="#E3A43A" />,
    p.dots(12, 12, 2.6, '#F2D18A', { cx: 50, cy: 64, stroke: '#C98A2A', sw: 0.5 }),
    p.leaves(6, 12, ['#2F7A35', '#3E8E3A'], 9, { cx: 50, cy: 65 }),
    p.leaves(5, 18, ['#6DBA4F'], 5),
  ],
  vc2: (p) => [
    <Plate />,
    <g transform="rotate(-8 50 52)">
      <rect x="29" y="33" width="42" height="38" rx="5" fill="#D9963E" />
      <rect x="31" y="35" width="38" height="34" rx="4" fill="#EDBD62" />
    </g>,
    p.blob(5, '#B5762B', 40, 44, 0.3),
    p.blob(4, '#B5762B', 60, 60, 0.3),
    p.blob(3.5, '#C4853A', 57, 41, 0.3),
    p.rings(3, 9, 3.6, '#5F9B35', '#D9E8A8', { cx: 50, cy: 54 }),
    p.leaves(2, 4, ['#2F8A3C'], 9, { cx: 46, cy: 50 }),
  ],
  vc3: (p) => [
    <Plate />,
    ...[0, 1, 2, 3, 4].map((i) => (
      <g key={i} transform={`translate(${60 + (i % 2) * 7} ${36 + i * 7}) rotate(${-30 + i * 14})`}>
        <path d="M0 0h13a4 4 0 0 1 0 8H0z" fill="#B97A2A" />
        <path d="M0 1.5h12.5a2.5 2.5 0 0 1 0 5H0z" fill="#F2C766" />
      </g>
    )),
    p.blob(17, '#6DAA3C', 40, 52, 0.12, 14),
    <circle cx="40" cy="52" r="15" fill="#D48A36" />,
    <circle cx="40" cy="50.5" r="13.5" fill="#E6A04A" />,
    p.grains(16, 10, '#FFF6DD', { cx: 40, cy: 50, len: 2.6, w: 1.2 }),
  ],
  vc4: (p) => [
    <Plate />,
    p.blob(26, '#EAD9B0', 50, 52, 0.06),
    p.grains(55, 24, '#D8C38E'),
    p.leaves(7, 20, ['#4E8F2E', '#66A23F'], 10, { jagged: true }),
    <Avocado x={36} y={44} rot={20} n={4} />,
    ...[[62, 46], [56, 62], [42, 66]].map(([x, y], i) => (
      <path key={i} d={`M${x} ${y}c-3-3 0-6 3-5 3-3 6 0 5 3 3 3 0 6-3 5-3 3-6 0-5-3z`} fill="#8B5A2B" />
    )),
    p.dots(14, 22, 1.4, '#C8243C'),
  ],
  vc5: (p) => [
    <Plate />,
    p.blob(25, '#E6D3A6'),
    p.grains(80, 22, '#F2E6C6'),
    ...[[42, 44, 10], [58, 48, -25], [48, 62, 40], [62, 62, -60]].map(([x, y, rot], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path d="M-7 0a7 5 0 0 1 14 0z" fill="#8B5A2B" />
        <path d="M-3 0h6v6a3 2 0 0 1-6 0z" fill="#EAD3A3" />
      </g>
    )),
    p.dots(14, 20, 0.9, '#3E8E3A'),
  ],

  /* Il Pescato */
  ip1: (p) => [
    <Plate />,
    p.strands(22, 24, '#F3D584', 2.3),
    p.strands(6, 22, '#E8C46A', 2.3),
    ...[[36, 38, 20], [62, 40, -30], [66, 60, 60], [40, 66, 140], [52, 50, -10], [30, 54, 90]].map(([x, y, rot], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path d="M-5.5 0a5.5 4.5 0 0 1 11 0z" fill="#E6D3BC" stroke="#A8927A" strokeWidth=".8" />
        <path d="M-5 0a5 3.6 0 0 0 10 0z" fill="#6B5A4A" />
        <path d="M-3 -2.6l1 2.6M0 -3.4v3.4M3 -2.6l-1 2.6" stroke="#B9A48C" strokeWidth=".6" />
      </g>
    )),
    p.dots(16, 22, 0.8, '#2F8A3C'),
    p.dots(4, 18, 0.9, '#D8402B'),
  ],
  ip2: (p) => [
    <Plate />,
    p.cubes(8, 7, 6, ['#F2C94C', '#E9B83A'], { cx: 54, cy: 70 }),
    <path d="M18 46c10-14 34-14 44 0-10 14-34 14-44 0z" fill="#A9BCC6" />,
    <path d="M20 44c10-11 32-11 40 0" fill="#7F98A6" />,
    <path d="M60 46l13-9v18z" fill="#8FA8B5" />,
    <path d="M32 40l3 12M40 39l3 13M48 40l3 12" stroke="#5E7684" strokeWidth="1.4" strokeLinecap="round" />,
    <circle cx="24" cy="44.5" r="2" fill="#fff" />,
    <circle cx="24" cy="44.5" r="1" fill="#1F2A36" />,
    <circle cx="70" cy="64" r="7" fill="#F7D046" />,
    <circle cx="70" cy="64" r="5.4" fill="#FFF3B8" />,
    <Sprig x={30} y={64} rot={-15} />,
  ],
  ip3: (p) => [
    <Plate />,
    p.cubes(9, 22, 6, ['#F2D49B', '#EBC57E']),
    ...[[38, 42, 0], [60, 44, 70], [56, 62, 160], [38, 62, 230], [49, 51, 300]].map(([x, y, rot], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path d="M0 0a7 7 0 1 1 7 7a4 4 0 0 1-4-4" stroke="#C2577A" strokeWidth="4.2" strokeLinecap="round" fill="none" />
        <circle cx="6" cy="-4" r=".9" fill="#F7C9D5" />
        <circle cx="10" cy="1" r=".9" fill="#F7C9D5" />
      </g>
    )),
    p.cubes(7, 20, 3, '#9CCB5E'),
    p.dots(16, 22, 0.8, '#2F8A3C'),
  ],
  ip4: (p) => [
    <Plate />,
    p.rings(7, 20, 5.2, '#D9A040', '#F6F2EA'),
    ...[[56, 36, 30], [38, 58, -40], [62, 60, 120]].map(([x, y, rot], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path d="M0 0a7 7 0 1 0 7 7" stroke="#E79A45" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M7 7l4 3-1 -5z" fill="#E4572E" />
      </g>
    )),
    ...[[34, 38, -20], [50, 68, 15], [68, 46, 80]].map(([x, y, rot], i) => <ellipse key={`a${i}`} cx={x} cy={y} rx="8" ry="2.6" fill="#E3B15A" transform={`rotate(${rot} ${x} ${y})`} />),
    <Lemon x={50} y={52} rot={-30} />,
  ],
  ip5: (p) => [
    <Plate />,
    <circle cx="50" cy="52" r="19" fill="#7FAF45" />,
    <circle cx="50" cy="52" r="17.5" fill="#B7D86B" />,
    <circle cx="50" cy="50" r="13" fill="#9E1F33" />,
    p.cubes(16, 10, 4.4, ['#B8283C', '#C93A4C', '#A82235'], { cx: 50, cy: 50, rad: 1 }),
    p.dots(18, 11, 0.55, '#FFF6E0', { cx: 50, cy: 50 }),
    p.rings(4, 8, 1.5, '#5BA041', '#D9EFC2', { cx: 50, cy: 50 }),
    <Lemon x={72} y={72} rot={-45} color="#7DB83A" pith="#DDF0B5" />,
  ],
}
/* eslint-enable react/jsx-key */

export function DishArt({ dish, size = 64, className = '', rounded = 18 }) {
  const draw = DISHES[dish.id]
  const tint = LOGOS[dish.restaurantId]?.tint ?? '#f3f3f3'
  const layers = draw ? draw(painter(dish.id)) : [<Plate key="p" />]
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`shrink-0 ${className}`} role="img" aria-label={`Illustrazione: ${dish.name}`}>
      <rect width="100" height="100" rx={rounded} fill={tint} />
      {layers.map((l, i) => (
        <g key={i}>{l}</g>
      ))}
    </svg>
  )
}
