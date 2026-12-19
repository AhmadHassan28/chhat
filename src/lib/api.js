// Data layer: Open-Meteo Forecast, Air Quality and Geocoding (free, no key).
// Parameter names verified against the live API on 2026-12-19.
//
// Rules (CLAUDE.md §2, §4):
//   • 8 s timeout on every request.
//   • Cache: 30 min per city, 60 min for the 20-city map.
//   • ANY failure → bundled real Lahore snapshot with isDemo: true.
//     The UI shows a "Demo data" badge; it never shows a blank screen.
//   • Times stay as the API's local wall-clock strings (timezone=auto).

import demoForecastRaw from '../data/demo-lahore-forecast.json'
import demoAirRaw from '../data/demo-lahore-aqi.json'
import demoNationalRaw from '../data/demo-national.json'
import { cacheRead, cacheWrite, locationKey, TTL_CITY, TTL_NATIONAL } from './cache.js'

export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
export const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
export const TIMEOUT_MS = 8000

export const HOURLY_VARS = [
  'temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'wind_gusts_10m',
  'precipitation_probability', 'precipitation', 'cloud_cover', 'shortwave_radiation',
  'vapour_pressure_deficit', 'et0_fao_evapotranspiration', 'is_day',
]
export const DAILY_VARS = [
  'sunrise', 'sunset', 'precipitation_probability_max', 'temperature_2m_max', 'temperature_2m_min',
]
export const AIR_VARS = ['pm2_5', 'us_aqi']

export const DEMO_LOCATION = { name: 'Lahore', lat: 31.5204, lon: 74.3587, timezone: 'Asia/Karachi' }

// ── URL builders ────────────────────────────────────────────────────

export function forecastUrl(lat, lon, days = 7) {
  const p = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    forecast_days: String(days),
    hourly: HOURLY_VARS.join(','),
    daily: DAILY_VARS.join(','),
  })
  return `${FORECAST_URL}?${p}`
}

/** One request for many places: comma-separated lists → array response. */
export function multiForecastUrl(places, days = 2) {
  const p = new URLSearchParams({
    latitude: places.map((c) => c.lat).join(','),
    longitude: places.map((c) => c.lon).join(','),
    timezone: 'auto',
    forecast_days: String(days),
    hourly: HOURLY_VARS.join(','),
    daily: DAILY_VARS.join(','),
  })
  return `${FORECAST_URL}?${p}`
}

export function airUrl(lat, lon, days = 5) {
  const p = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    forecast_days: String(days),
    hourly: AIR_VARS.join(','),
  })
  return `${AIR_URL}?${p}`
}

export function geoUrl(name, count = 10) {
  const p = new URLSearchParams({ name, count: String(count), language: 'en', format: 'json' })
  return `${GEO_URL}?${p}`
}

// ── Normalizers (pure) ─────────────────────────────────────────────

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** Raw Open-Meteo forecast → Forecast shape from CLAUDE.md §4. */
export function normalizeForecast(raw, location = {}, { isDemo = false, fetchedAt = Date.now() } = {}) {
  if (!raw?.hourly?.time) throw new Error('Forecast response has no hourly data')
  const h = raw.hourly
  const d = raw.daily ?? { time: [] }
  const hours = h.time.map((time, i) => ({
    time,
    temp: num(h.temperature_2m?.[i]),
    rh: num(h.relative_humidity_2m?.[i]),
    wind: num(h.wind_speed_10m?.[i]),
    gust: num(h.wind_gusts_10m?.[i]),
    rainProb: num(h.precipitation_probability?.[i]),
    rain: num(h.precipitation?.[i]),
    cloud: num(h.cloud_cover?.[i]),
    radiation: num(h.shortwave_radiation?.[i]),
    vpd: num(h.vapour_pressure_deficit?.[i]),
    et0: num(h.et0_fao_evapotranspiration?.[i]),
    isDay: h.is_day?.[i] === 1 ? 1 : 0,
  }))
  const days = (d.time ?? []).map((date, i) => ({
    date,
    sunrise: d.sunrise?.[i] ?? null,
    sunset: d.sunset?.[i] ?? null,
    rainProbMax: num(d.precipitation_probability_max?.[i]),
    tMax: num(d.temperature_2m_max?.[i]),
    tMin: num(d.temperature_2m_min?.[i]),
  }))
  return {
    isDemo,
    fetchedAt,
    location: {
      name: location.name ?? 'Meri location',
      lat: location.lat ?? raw.latitude,
      lon: location.lon ?? raw.longitude,
      timezone: raw.timezone ?? location.timezone ?? 'Asia/Karachi',
    },
    hours,
    days,
  }
}

/** Raw air-quality response → AirQuality shape. */
export function normalizeAir(raw, { isDemo = false, fetchedAt = Date.now() } = {}) {
  if (!raw?.hourly?.time) throw new Error('Air-quality response has no hourly data')
  const h = raw.hourly
  return {
    isDemo,
    fetchedAt,
    hours: h.time.map((time, i) => ({ time, pm25: num(h.pm2_5?.[i]), aqi: num(h.us_aqi?.[i]) })),
  }
}

// ── Time helpers for demo data ─────────────────────────────────────

/** Today's date ("YYYY-MM-DD") in a given IANA timezone. */
export function todayIn(timezone = 'Asia/Karachi', now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

function dayDiff(fromISO, toISO) {
  const a = Date.UTC(...fromISO.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)))
  const b = Date.UTC(...toISO.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)))
  return Math.round((b - a) / 86400000)
}

function addDays(stamp, n) {
  if (!stamp || n === 0) return stamp
  const [date, time] = stamp.split('T')
  const [y, m, d] = date.split('-').map(Number)
  const shifted = new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
  return time === undefined ? shifted : `${shifted}T${time}`
}

/** Re-date a snapshot so its first day becomes `todayISO`. The weather is the
 *  real Lahore snapshot; only the calendar moves, so demo mode still reads as
 *  "aaj" and every screen has data. The Demo badge stays visible. */
export function shiftToDate(data, todayISO) {
  const first = data.days?.[0]?.date ?? data.hours?.[0]?.time?.slice(0, 10)
  if (!first) return data
  const n = dayDiff(first, todayISO)
  if (n === 0) return data
  return {
    ...data,
    hours: data.hours.map((h) => ({ ...h, time: addDays(h.time, n) })),
    ...(data.days && {
      days: data.days.map((d) => ({
        ...d,
        date: addDays(d.date, n),
        sunrise: addDays(d.sunrise, n),
        sunset: addDays(d.sunset, n),
      })),
    }),
  }
}

// ── Demo builders ─────────────────────────────────────────────────

export function demoForecast(now = new Date()) {
  const f = normalizeForecast(demoForecastRaw, DEMO_LOCATION, { isDemo: true, fetchedAt: now.getTime() })
  return shiftToDate(f, todayIn(DEMO_LOCATION.timezone, now))
}

export function demoAir(now = new Date()) {
  const a = normalizeAir(demoAirRaw, { isDemo: true, fetchedAt: now.getTime() })
  return shiftToDate(a, todayIn(DEMO_LOCATION.timezone, now))
}

/** National demo: [{ city, forecast }] from the bundled 20-city snapshot. */
export function demoNational(cities, now = new Date()) {
  const today = todayIn('Asia/Karachi', now)
  return cities.map((city, i) => {
    const raw = demoNationalRaw.responses[i]
    const f = normalizeForecast(raw, city, { isDemo: true, fetchedAt: now.getTime() })
    return { city, forecast: shiftToDate(f, today) }
  })
}

// ── Fetching ───────────────────────────────────────────────────────

/** fetch + JSON with a hard timeout. Throws on HTTP errors and API errors. */
export async function fetchJson(url, { timeout = TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
  let timer
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      ctrl?.abort()
      reject(new Error(`Timeout after ${timeout} ms`))
    }, timeout)
  })
  try {
    const res = await Promise.race([fetchImpl(url, { signal: ctrl?.signal }), timeoutPromise])
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await Promise.race([res.json(), timeoutPromise])
    if (json && json.error) throw new Error(json.reason || 'Open-Meteo error')
    return json
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Forecast for a location. Order: fresh cache → network → stale cache → demo.
 * Returns the Forecast shape; `isDemo` / `isStale` tell the UI what to badge.
 */
export async function getForecast(location, opts = {}) {
  const { force = false, now = new Date(), fetchImpl, storage, onError } = opts
  const key = locationKey('fc', location.lat, location.lon)
  const cached = cacheRead(key, TTL_CITY, { now: now.getTime(), storage })
  if (cached?.fresh && !force) return { ...cached.value, location: { ...cached.value.location, name: location.name } }
  try {
    const raw = await fetchJson(forecastUrl(location.lat, location.lon), { fetchImpl })
    const f = normalizeForecast(raw, location, { fetchedAt: now.getTime() })
    cacheWrite(key, f, { now: now.getTime(), storage })
    return f
  } catch (err) {
    onError?.(err)
    if (cached) return { ...cached.value, isStale: true }
    return demoForecast(now)
  }
}

export async function getAirQuality(location, opts = {}) {
  const { force = false, now = new Date(), fetchImpl, storage, onError } = opts
  const key = locationKey('aq', location.lat, location.lon)
  const cached = cacheRead(key, TTL_CITY, { now: now.getTime(), storage })
  if (cached?.fresh && !force) return cached.value
  try {
    const raw = await fetchJson(airUrl(location.lat, location.lon), { fetchImpl })
    const a = normalizeAir(raw, { fetchedAt: now.getTime() })
    cacheWrite(key, a, { now: now.getTime(), storage })
    return a
  } catch (err) {
    onError?.(err)
    if (cached) return { ...cached.value, isStale: true }
    return demoAir(now)
  }
}

/** All 20 cities in ONE request (Open-Meteo multi-location), cached 60 min. */
export async function getNational(cities, opts = {}) {
  const { force = false, now = new Date(), fetchImpl, storage, onError } = opts
  const key = 'national:v1'
  const cached = cacheRead(key, TTL_NATIONAL, { now: now.getTime(), storage })
  if (cached?.fresh && !force) return cached.value
  try {
    const raw = await fetchJson(multiForecastUrl(cities), { fetchImpl })
    const list = Array.isArray(raw) ? raw : [raw]
    if (list.length !== cities.length) throw new Error('City count mismatch')
    const result = {
      isDemo: false,
      fetchedAt: now.getTime(),
      items: cities.map((city, i) => ({
        city,
        forecast: normalizeForecast(list[i], city, { fetchedAt: now.getTime() }),
      })),
    }
    cacheWrite(key, result, { now: now.getTime(), storage })
    return result
  } catch (err) {
    onError?.(err)
    if (cached) return { ...cached.value, isStale: true }
    return { isDemo: true, fetchedAt: now.getTime(), items: demoNational(cities, now) }
  }
}

/** Place search, Pakistani results first. Returns [] on any failure. */
export async function searchPlaces(query, { fetchImpl } = {}) {
  const q = String(query || '').trim()
  if (q.length < 2) return []
  try {
    const json = await fetchJson(geoUrl(q), { fetchImpl })
    return rankPlaces(json?.results ?? []).slice(0, 5)
  } catch {
    return []
  }
}

/** Pure: PK first, then by population; normalized to {name, lat, lon, ...}. */
export function rankPlaces(results) {
  return results
    .map((r) => ({
      name: r.name,
      lat: r.latitude,
      lon: r.longitude,
      admin1: r.admin1 ?? '',
      country: r.country ?? '',
      countryCode: r.country_code ?? '',
      population: r.population ?? 0,
    }))
    .sort((a, b) => (b.countryCode === 'PK') - (a.countryCode === 'PK') || b.population - a.population)
}
