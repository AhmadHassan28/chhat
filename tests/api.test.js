import { describe, expect, it, vi } from 'vitest'
import {
  airUrl, demoAir, demoForecast, demoNational, fetchJson, forecastUrl, getAirQuality,
  getForecast, getNational, multiForecastUrl, normalizeForecast, rankPlaces, shiftToDate, todayIn,
  HOURLY_VARS, DAILY_VARS,
} from '../src/lib/api.js'
import { cacheRead, cacheWrite, TTL_CITY } from '../src/lib/cache.js'
import { distanceKm, isValidLocation, locationFromCoords, nearestCity, CITIES } from '../src/lib/location.js'
import { currentHourIndex, partsInTz } from '../src/lib/time.js'
import demoRaw from '../src/data/demo-lahore-forecast.json'

// In-memory localStorage stand-in
function fakeStorage() {
  const m = new Map()
  return {
    get length() { return m.size },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  }
}
const okFetch = (body) => vi.fn(async () => ({ ok: true, json: async () => body }))
const failFetch = () => vi.fn(async () => { throw new Error('offline') })
const LAHORE = { name: 'Lahore', lat: 31.5204, lon: 74.3587 }
const NOW = new Date('2026-12-20T05:00:00Z') // 10:00 in Pakistan

describe('URL builders use the verified Open-Meteo parameter names', () => {
  it('forecast', () => {
    const u = new URL(forecastUrl(31.52, 74.36))
    expect(u.searchParams.get('timezone')).toBe('auto')
    expect(u.searchParams.get('forecast_days')).toBe('7')
    expect(u.searchParams.get('hourly').split(',')).toEqual(HOURLY_VARS)
    expect(u.searchParams.get('daily').split(',')).toEqual(DAILY_VARS)
  })
  it('multi-location and air quality', () => {
    const u = new URL(multiForecastUrl([{ lat: 1, lon: 2 }, { lat: 3, lon: 4 }]))
    expect(u.searchParams.get('latitude')).toBe('1,3')
    expect(u.searchParams.get('longitude')).toBe('2,4')
    const a = new URL(airUrl(31.5, 74.3))
    expect(a.searchParams.get('hourly')).toBe('pm2_5,us_aqi')
    expect(a.searchParams.get('forecast_days')).toBe('5')
  })
})

describe('normalizeForecast', () => {
  const f = normalizeForecast(demoRaw, LAHORE, { fetchedAt: 1 })
  it('produces the CLAUDE.md §4 shape', () => {
    expect(f.hours).toHaveLength(168)
    expect(f.days).toHaveLength(7)
    expect(Object.keys(f.hours[0]).sort()).toEqual(
      ['cloud', 'et0', 'gust', 'isDay', 'rain', 'rainProb', 'radiation', 'rh', 'temp', 'time', 'vpd', 'wind'].sort(),
    )
    expect(f.location).toMatchObject({ name: 'Lahore', timezone: 'Asia/Karachi' })
  })
  it('turns missing values into null instead of crashing', () => {
    const raw = { hourly: { time: ['2026-12-20T10:00'], temperature_2m: [null], is_day: [1] } }
    const g = normalizeForecast(raw, LAHORE)
    expect(g.hours[0]).toMatchObject({ temp: null, et0: null, isDay: 1 })
    expect(g.days).toEqual([])
  })
  it('throws on a response without hourly data', () => {
    expect(() => normalizeForecast({}, LAHORE)).toThrow()
  })
})

describe('demo mode', () => {
  it('re-dates the real Lahore snapshot to today (PKT) and flags isDemo', () => {
    const f = demoForecast(NOW)
    expect(f.isDemo).toBe(true)
    expect(f.days[0].date).toBe('2026-12-20')
    expect(f.hours[0].time).toBe('2026-12-20T00:00')
    expect(f.days[0].sunrise.startsWith('2026-12-20T')).toBe(true)
    expect(demoAir(NOW).hours[0].time).toBe('2026-12-20T00:00')
  })
  it('shiftToDate crosses month and year boundaries', () => {
    const d = { hours: [{ time: '2026-12-31T23:00' }], days: [{ date: '2026-12-31', sunrise: null, sunset: null }] }
    const s = shiftToDate(d, '2027-01-02')
    expect(s.hours[0].time).toBe('2027-01-02T23:00')
    expect(s.days[0].date).toBe('2027-01-02')
  })
  it('national demo has all 20 cities with hours', () => {
    const items = demoNational(CITIES, NOW)
    expect(items).toHaveLength(20)
    items.forEach(({ forecast }) => expect(forecast.hours.length).toBe(48))
  })
})

describe('fetching with fallback', () => {
  it('times out and falls back to demo', async () => {
    const never = vi.fn(() => new Promise(() => {}))
    await expect(fetchJson('https://x', { timeout: 20, fetchImpl: never })).rejects.toThrow(/Timeout/)
  })
  it('treats an Open-Meteo error body as a failure', async () => {
    await expect(fetchJson('https://x', { fetchImpl: okFetch({ error: true, reason: 'bad' }) })).rejects.toThrow('bad')
  })
  it('network failure → demo forecast with isDemo', async () => {
    const f = await getForecast(LAHORE, { fetchImpl: failFetch(), storage: fakeStorage(), now: NOW })
    expect(f.isDemo).toBe(true)
    expect(f.hours.length).toBeGreaterThan(0)
    const a = await getAirQuality(LAHORE, { fetchImpl: failFetch(), storage: fakeStorage(), now: NOW })
    expect(a.isDemo).toBe(true)
  })
  it('success is cached for 30 min: second call makes no request', async () => {
    const storage = fakeStorage()
    const fetchImpl = okFetch(demoRaw)
    const a = await getForecast(LAHORE, { fetchImpl, storage, now: NOW })
    expect(a.isDemo).toBe(false)
    await getForecast(LAHORE, { fetchImpl, storage, now: new Date(NOW.getTime() + 29 * 60000) })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    await getForecast(LAHORE, { fetchImpl, storage, now: new Date(NOW.getTime() + 31 * 60000) })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
  it('offline with an old cache → stale data, not demo', async () => {
    const storage = fakeStorage()
    await getForecast(LAHORE, { fetchImpl: okFetch(demoRaw), storage, now: NOW })
    const later = new Date(NOW.getTime() + 5 * 3600000)
    const f = await getForecast(LAHORE, { fetchImpl: failFetch(), storage, now: later })
    expect(f.isStale).toBe(true)
    expect(f.isDemo).toBe(false)
  })
  it('national: one request for 20 cities; wrong count → demo', async () => {
    const list = CITIES.map(() => demoRaw)
    const fetchImpl = okFetch(list)
    const n = await getNational(CITIES, { fetchImpl, storage: fakeStorage(), now: NOW })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(n.items).toHaveLength(20)
    const bad = await getNational(CITIES, { fetchImpl: okFetch([demoRaw]), storage: fakeStorage(), now: NOW })
    expect(bad.isDemo).toBe(true)
  })
})

describe('cache', () => {
  it('reports freshness and survives broken JSON', () => {
    const storage = fakeStorage()
    cacheWrite('k', { a: 1 }, { now: 0, storage })
    expect(cacheRead('k', TTL_CITY, { now: 1000, storage })).toMatchObject({ fresh: true, value: { a: 1 } })
    expect(cacheRead('k', TTL_CITY, { now: TTL_CITY + 1, storage }).fresh).toBe(false)
    storage.setItem('chhat.cache.bad', '{not json')
    expect(cacheRead('bad', TTL_CITY, { storage })).toBeNull()
    expect(cacheRead('k', TTL_CITY, { storage: null })).toBeNull()
  })
})

describe('places + location', () => {
  it('ranks Pakistani results first', () => {
    const r = rankPlaces([
      { name: 'Hyderabad', latitude: 17.4, longitude: 78.5, country_code: 'IN', country: 'India', population: 6e6 },
      { name: 'Hyderabad', latitude: 25.4, longitude: 68.4, country_code: 'PK', country: 'Pakistan', population: 1.9e6 },
    ])
    expect(r[0].countryCode).toBe('PK')
  })
  it('names a GPS fix after the nearest city within 40 km', () => {
    expect(locationFromCoords(31.47, 74.27).name).toBe('Lahore')
    expect(locationFromCoords(26.0, 63.0).name).toBe('Meri location')
    expect(nearestCity(24.9, 67.1).city.name).toBe('Karachi')
    expect(Math.round(distanceKm(CITIES[0], CITIES[1]))).toBeGreaterThan(1000)
  })
  it('rejects corrupted stored locations', () => {
    expect(isValidLocation({ name: 'X', lat: 'a', lon: 2 })).toBe(false)
    expect(isValidLocation(null)).toBe(false)
    expect(isValidLocation(LAHORE)).toBe(true)
  })
  it('has 20 cities with population + source', () => {
    expect(CITIES).toHaveLength(20)
    CITIES.forEach((c) => {
      expect(c.population).toBeGreaterThan(100000)
      expect(c.populationSource).toBeTruthy()
      expect(typeof c.approximate).toBe('boolean')
    })
  })
})

describe('timezone helpers', () => {
  it('uses Pakistan time regardless of device timezone', () => {
    expect(todayIn('Asia/Karachi', new Date('2026-12-20T20:00:00Z'))).toBe('2026-12-21')
    expect(partsInTz('Asia/Karachi', NOW)).toEqual({ date: '2026-12-20', h: 10, m: 0 })
    const f = demoForecast(NOW)
    expect(f.hours[currentHourIndex(f.hours, 'Asia/Karachi', NOW)].time).toBe('2026-12-20T10:00')
  })
})
