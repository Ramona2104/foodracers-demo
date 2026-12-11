// Loghi dei ristoranti (SVG originali, nessun marchio reale) e foto dei piatti.
// Loghi e foto finiscono dentro il file pubblicato: la demo non carica nulla da internet.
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

/* ---------- Foto dei piatti ---------- */
// Foto Pexels (vedi public/dishes/FONTI.txt), ritagliate in quadrato e compresse da
// scripts/prepare-dish-photos.py. Vite le include nel file pubblicato.
const PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/dishes/*.webp', { eager: true, query: '?url', import: 'default' })).map(([path, url]) => [
    path.split('/').pop().replace('.webp', ''),
    url,
  ]),
)

// `rounded` è il raggio degli angoli in percentuale del lato, come nelle card
export function DishPhoto({ dish, size = 64, className = '', rounded = 18 }) {
  const src = PHOTOS[dish.id]
  const style = { width: size, height: size, borderRadius: (rounded / 100) * size }
  if (!src)
    return (
      <span className={`grid shrink-0 place-items-center ${className}`} style={{ ...style, background: LOGOS[dish.restaurantId]?.tint ?? '#f3f3f3' }}>
        <RestaurantLogo id={dish.restaurantId} size={Math.round(size * 0.45)} />
      </span>
    )
  return <img src={src} alt={dish.name} width={size} height={size} draggable={false} decoding="async" className={`shrink-0 bg-paper object-cover ring-1 ring-black/5 ${className}`} style={style} />
}
