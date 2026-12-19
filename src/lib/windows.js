// Small household windows (pure): when to open the window in smog (khidki),
// when to sit in the sun (dhoop), and whether the wind will steal the
// dupatta. CLAUDE.md §3 P1-2, P1-3, P1-6 and §5.5.
//
// Timing: AQI, temperature and wind speed are values AT the hour; radiation,
// rain and gusts describe the hour BEFORE the stamp (see drying.js). So a
// sunny row at 13:00 means sun from 12:00 to 13:00.

import { addMinutes } from './time.js'

export const AQI_OPEN = 100 // US AQI ≤ 100: open the window
export const AQI_SHORT = 150 // 101–150: only a short while; above: keep it shut
export const AQI_EXTEND = 10 // a neighbouring hour this close joins the window
export const GUST_LIMIT = 35 // km/h, daytime gust that lifts a dupatta
export const SUN_RADIATION = 300 // W/m² — sun strong enough to sit in
export const SUN_TEMP_MIN = 12
export const SUN_TEMP_MAX = 28

const isRainy = (h) => (h.rainProb ?? 0) >= 50 || (h.rain ?? 0) > 0.1
const onDate = (hours, date) => hours.filter((h) => h.time.startsWith(date))

/** US AQI → 'open' | 'short' | 'closed' (null when unknown). */
export function khidkiVerdict(aqi) {
  if (aqi == null || Number.isNaN(aqi)) return null
  if (aqi <= AQI_OPEN) return 'open'
  if (aqi <= AQI_SHORT) return 'short'
  return 'closed'
}

/**
 * Best 1–2 consecutive daytime hours to air the house: the cleanest hour
 * (lowest AQI; on a tie, the windier one clears the room faster), joined by
 * its cleaner neighbour if that is within AQI_EXTEND.
 * → { start, end, aqi, verdict, worst } or null when there is no data.
 */
export function bestVentilationHours(aqiHours, weatherHours, date) {
  const weather = new Map(onDate(weatherHours, date).map((h) => [h.time, h]))
  const day = onDate(aqiHours, date)
    .map((a) => ({ ...a, w: weather.get(a.time) }))
    .filter((a) => a.aqi != null && a.w?.isDay === 1)
  if (day.length === 0) return null

  let best = 0
  for (let i = 1; i < day.length; i++) {
    const a = day[i]
    const b = day[best]
    if (a.aqi < b.aqi || (a.aqi === b.aqi && (a.w.wind ?? 0) > (b.w.wind ?? 0))) best = i
  }
  const near = [day[best - 1], day[best + 1]]
    .filter((n) => n && n.aqi - day[best].aqi <= AQI_EXTEND && consecutive(n.time, day[best].time))
    .sort((x, y) => x.aqi - y.aqi || (y.w.wind ?? 0) - (x.w.wind ?? 0))[0]
  const picked = [day[best], near].filter(Boolean).sort((x, y) => (x.time < y.time ? -1 : 1))

  const aqi = Math.round(picked.reduce((s, h) => s + h.aqi, 0) / picked.length)
  return {
    start: picked[0].time,
    end: addMinutes(picked[picked.length - 1].time, 60),
    aqi,
    verdict: khidkiVerdict(aqi),
    worst: Math.max(...day.map((h) => h.aqi)),
  }
}

function consecutive(a, b) {
  return addMinutes(a, 60) === b || addMinutes(b, 60) === a
}

/**
 * Best time to sit in the sun (dhoop sekna): daytime, dry, strong sun,
 * pleasant 12–28 °C. Picks the sunniest 2-hour stretch (or 1 hour).
 * → { start, end, temp } or null.
 */
export function bestSunHours(weatherHours, date) {
  const rows = onDate(weatherHours, date)
  const good = (h) =>
    h &&
    (h.radiation ?? 0) >= SUN_RADIATION &&
    !isRainy(h) &&
    h.temp != null &&
    h.temp >= SUN_TEMP_MIN &&
    h.temp <= SUN_TEMP_MAX
  let best = null
  for (let i = 0; i < rows.length; i++) {
    if (!good(rows[i])) continue
    const pair = good(rows[i + 1]) && consecutive(rows[i].time, rows[i + 1].time) ? [rows[i], rows[i + 1]] : [rows[i]]
    const sun = pair.reduce((s, h) => s + h.radiation, 0)
    if (!best || pair.length > best.rows.length || (pair.length === best.rows.length && sun > best.sun)) {
      best = { rows: pair, sun }
    }
  }
  if (!best) return null
  const r = best.rows
  return {
    // each row is the hour before its stamp
    start: addMinutes(r[0].time, -60),
    end: r[r.length - 1].time,
    temp: Math.round(r.reduce((s, h) => s + h.temp, 0) / r.length),
  }
}

/** Daytime gust ≥ GUST_LIMIT → { gust, time } (the strongest), else null. */
export function windAlert(hours, date) {
  let top = null
  for (const h of onDate(hours, date)) {
    if (h.isDay !== 1 || h.gust == null || h.gust < GUST_LIMIT) continue
    if (!top || h.gust > top.gust) top = { gust: Math.round(h.gust), time: h.time }
  }
  return top
}
