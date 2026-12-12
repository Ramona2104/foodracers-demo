// Icone lineari (stroke), coerenti con lo stile delle statistiche del sito Rotary.
const base = {
  width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
}

export const IconCalendar = (p) => (
  <svg {...base} {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="1.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /><path d="M8 14h3M8 17h6" /></svg>
)
export const IconTrend = (p) => (
  <svg {...base} {...p}><path d="M3 6l6 6 4-4 8 8" /><path d="M15 16h6v-6" /></svg>
)
export const IconPin = (p) => (
  <svg {...base} {...p}><path d="M12 21s-6.5-6.2-6.5-11.3a6.5 6.5 0 1113 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.7" r="2.3" /></svg>
)
export const IconArrowDown = (p) => (
  <svg {...base} {...p}><path d="M12 5v14M6 13l6 6 6-6" /></svg>
)
export const IconDownload = (p) => (
  <svg {...base} {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
)
export const IconShare = (p) => (
  <svg {...base} {...p}><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" /></svg>
)
export const IconCheck = (p) => (
  <svg {...base} {...p}><path d="M5 12.5l4.5 4.5L19 7" /></svg>
)
export const IconSkills = (p) => (
  <svg {...base} {...p}><path d="M14.5 5.5l4 4L9 19H5v-4z" /><path d="M12.5 7.5l4 4" /></svg>
)
export const IconNetwork = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="5" r="2.2" /><circle cx="5" cy="18" r="2.2" /><circle cx="19" cy="18" r="2.2" /><path d="M10.9 6.9L6.1 16M13.1 6.9l4.8 9.1M7.2 18h9.6" /></svg>
)
export const IconFlag = (p) => (
  <svg {...base} {...p}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
)
export const IconSettings = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></svg>
)

export const IconMountain = (p) => (
  <svg {...base} {...p}><path d="M2.5 19.5l6.5-11 4 6.5 2.5-3.5 6 8z" /><path d="M7 12.4l2 1.6 1.6-1.4" /></svg>
)
export const IconChild = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="5.5" r="2.5" /><path d="M7 10.5l5 1.5 5-1.5M12 12v4M12 16l-3 5M12 16l3 5" /></svg>
)
export const IconRadar = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12l5.5-5.5" /><circle cx="12" cy="12" r="1" /></svg>
)
export const IconExternal = (p) => (
  <svg {...base} {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
)

export const ICONS = { calendar: IconCalendar, trend: IconTrend, pin: IconPin, mountain: IconMountain, child: IconChild, radar: IconRadar }
