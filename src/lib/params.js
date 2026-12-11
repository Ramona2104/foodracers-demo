import { CONFIG } from '../config'

const search = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()

function resolveUniversity(raw) {
  if (!raw) return null
  const v = raw.trim().toLowerCase()
  const slug = CONFIG.universityAliases[v] || v
  return CONFIG.universities.some((u) => u.slug === slug) ? slug : null
}

export const PARAMS = {
  ateneo: resolveUniversity(search.get('ateneo')),
  ateneoRaw: search.get('ateneo'),
  demo: search.get('demo') === '1',
  admin: search.get('admin') === '1',
  utmSource: search.get('utm_source'),
  utmMedium: search.get('utm_medium'),
  utmCampaign: search.get('utm_campaign'),
}
