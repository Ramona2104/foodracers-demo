// Piccoli componenti condivisi: icone (SVG a tratto), card, tag, barre.
const PATHS = {
  clock: 'M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  wallet: 'M3 7h15a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7zm0 0V6a2 2 0 0 1 2-2h11 M16 14h2',
  pin: 'M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z M8.5 12l2.5 2.5 4.5-5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12 M18 6L6 18',
  send: 'M4 12l16-8-6 16-2.5-6.5z',
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15 M5 19c3-4 6-6 10-8',
  bag: 'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2',
  calendar: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6 M9 16h3',
  download: 'M12 4v11 M7 10l5 5 5-5 M5 20h14',
  truck: 'M3 6h11v10H3z M14 10h4l3 3v3h-7 M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  chef: 'M7 14v6h10v-6 M7 14a4 4 0 1 1 1.5-7.7A4 4 0 0 1 16 6a4 4 0 1 1 1 8z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5 M12 7.5v.5',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M16 3.5a4 4 0 0 1 0 7.5 M18 14.5a7 7 0 0 1 4 6.5',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  reset: 'M4 12a8 8 0 1 0 2.3-5.6 M4 4v5h5',
  lock: 'M6 11h12v10H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
}

export function Icon({ name, size = 20, className = '', stroke = 2 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

export function Card({ className = '', children, ...rest }) {
  return (
    <section className={`rounded-3xl border border-line bg-white p-6 ${className}`} {...rest}>
      {children}
    </section>
  )
}

const TAG_STYLE = {
  vegano: 'bg-leaf-soft text-leaf',
  vegetariano: 'bg-leaf-soft text-leaf',
  'senza glutine': 'bg-[#eef2ff] text-[#3730a3]',
  'senza lattosio': 'bg-[#e8f4fb] text-[#075985]',
  leggero: 'bg-[#fef6dc] text-[#8a5a00]',
  proteico: 'bg-brand-soft text-brand-dark',
  bilanciato: 'bg-[#f3eefe] text-[#6b3fa0]',
}

export function Tag({ children, small = false }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full font-semibold ${small ? 'px-2 py-0.5 text-[12px]' : 'px-2.5 py-0.5 text-[13px]'} ${TAG_STYLE[children] || 'bg-paper text-muted'}`}
    >
      {children}
    </span>
  )
}

export function Bar({ value, max, color = 'var(--color-brand)', height = 10 }) {
  const w = max ? Math.max(2, (value / max) * 100) : 0
  return (
    <div className="w-full overflow-hidden rounded-full bg-paper" style={{ height }}>
      <div className="h-full rounded-full" style={{ width: `${w}%`, background: color }} />
    </div>
  )
}

export function Label({ children, className = '' }) {
  return <div className={`text-[14px] font-semibold text-muted ${className}`}>{children}</div>
}
