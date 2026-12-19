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

/** "11:00" → "11", "15:30" → "3:30" — the way people say it. */
export function spokenTime(stamp) {
  const { h, m } = parseLocal(stamp)
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? String(h12) : `${h12}:${String(m).padStart(2, '0')}`
}

/** Two stamps → "1–3" or "11:30–1:30". */
export function spokenRange(from, to) {
  return `${spokenTime(from)}–${spokenTime(to)}`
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

/** Wall-clock parts of an instant in a timezone: { date, h, m }. */
export function partsInTz(timezone = 'Asia/Karachi', at = new Date()) {
  try {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(at).map((x) => [x.type, x.value]),
    )
    return { date: `${p.year}-${p.month}-${p.day}`, h: Number(p.hour), m: Number(p.minute) }
  } catch {
    return { date: at.toISOString().slice(0, 10), h: at.getUTCHours(), m: at.getUTCMinutes() }
  }
}

/** Index of the hour row for "now" (or the first row if out of range). */
export function currentHourIndex(hours, timezone, at = new Date()) {
  const { date, h } = partsInTz(timezone, at)
  const stamp = `${date}T${String(h).padStart(2, '0')}:00`
  const i = hours.findIndex((x) => x.time === stamp)
  return i === -1 ? 0 : i
}

// ── Minute arithmetic on naive local stamps ("YYYY-MM-DDTHH:MM") ──────
// We never go through the device timezone: stamps are Pakistan wall-clock.

/** "2026-12-20T15:30" → minutes since 1970-01-01T00:00 (naive, as if UTC). */
export function toMinutes(stamp) {
  const [date, time = '00:00'] = String(stamp).split('T')
  const [y, mo, d] = date.split('-').map(Number)
  const [h, m] = time.split(':').map(Number)
  return Date.UTC(y, mo - 1, d, h || 0, m || 0) / 60000
}

/** Inverse of toMinutes, rounded to the nearest minute. */
export function fromMinutes(min) {
  return new Date(Math.round(min) * 60000).toISOString().slice(0, 16)
}

/** Add minutes to a stamp. */
export function addMinutes(stamp, n) {
  return fromMinutes(toMinutes(stamp) + n)
}

/** "11:30" if same day as `nowStamp`, "kal 11:30" next day, "Mangal 11:30" later. */
export function relativeLabel(stamp, nowStamp, lang = 'ur', kalWord = lang === 'en' ? 'tomorrow' : 'kal') {
  const d = stamp.slice(0, 10)
  const today = nowStamp.slice(0, 10)
  const time = formatTime(stamp)
  if (d === today) return time
  const diff = Math.round((toMinutes(`${d}T00:00`) - toMinutes(`${today}T00:00`)) / 1440)
  if (diff === 1) return `${kalWord} ${time}`
  return `${weekdayName(d, lang)} ${time}`
}
