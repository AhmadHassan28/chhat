// Time helpers. Open-Meteo with timezone=auto returns local wall-clock
// strings like "2026-12-20T14:00" (no offset). Pakistan has no DST, so we
// treat these strings as naive local times and never convert through the
// device timezone — a judge in another country still sees Lahore times.

/** "2026-12-20T15:30" → { date: "2026-12-20", h: 15, m: 30 } */
export function parseLocal(iso) {
  const [date, time = '00:00'] = String(iso).split('T')
  const [h, m] = time.split(':').map(Number)
  return { date, h: h || 0, m: m || 0 }
}

/** 12-hour "3:30" style, no seconds, no am/pm (context makes it clear). */
export function formatClock(h, m = 0) {
  const hh = ((Math.floor(h) + 11) % 12) + 1
  return `${hh}:${String(Math.round(m)).padStart(2, '0')}`
}

/** "2026-12-20T15:30" → "3:30" */
export function formatTime(iso) {
  const { h, m } = parseLocal(iso)
  return formatClock(h, m)
}

/** Decimal hours (e.g. 15.5) → "3:30" */
export function formatDecimalHour(x) {
  let h = Math.floor(x)
  let m = Math.round((x - h) * 60)
  if (m === 60) { h += 1; m = 0 }
  return formatClock(h, m)
}

const DAYS_UR = ['Itwaar', 'Peer', 'Mangal', 'Budh', 'Jumeraat', 'Jumma', 'Hafta']
const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Weekday for a "YYYY-MM-DD" date, computed in UTC so device timezone can't shift it. */
export function weekdayName(dateISO, lang = 'ur') {
  const [y, mo, d] = dateISO.split('-').map(Number)
  const idx = new Date(Date.UTC(y, mo - 1, d)).getUTCDay()
  return (lang === 'en' ? DAYS_EN : DAYS_UR)[idx]
}

/** "2026-12-20" → "20 Dec" */
export function shortDate(dateISO) {
  const [, mo, d] = dateISO.split('-').map(Number)
  return `${d} ${MONTHS[mo - 1]}`
}
