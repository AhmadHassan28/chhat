// "Pakistan ki Chhat" (pure): dhulai scores for 20 cities, the big number
// (people whose city has a good laundry day) and a simple map projection.
// CLAUDE.md §3 P1-4, §5.5.

import { dayLaundryReport } from './drying.js'

export const GOOD_THRESHOLD = 6
const BAD_REASONS = ['baarish', 'dhund', 'nami']

/**
 * Score every city for one date, best first. Ties: bigger city first (more
 * people care), then name. items: [{ city, forecast }] from getNational().
 */
export function cityScores(items, date) {
  return items
    .map(({ city, forecast }) => {
      const day = forecast.days.find((d) => d.date === date) ?? null
      if (!day) return null
      const r = dayLaundryReport(forecast.hours, date, {}, day)
      const villain = r.rainCapped ? 'baarish' : (r.reasons.find((k) => BAD_REASONS.includes(k)) ?? null)
      return { city, score: r.score, band: r.band, villain }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || b.city.population - a.city.population || a.city.name.localeCompare(b.city.name))
}

/** Sum of populations of cities scoring ≥ threshold. */
export function peopleWithGoodDhulai(cities, threshold = GOOD_THRESHOLD) {
  return cities.reduce((sum, c) => {
    const pop = c.population ?? c.city?.population ?? 0
    return c.score >= threshold ? sum + pop : sum
  }, 0)
}

/**
 * People count in words. ur: crore (10 million) / lakh (100 thousand),
 * en: million. 23_400_000 → { value: '2.3', unit: 'crore' }.
 */
export function formatPeople(n, lang = 'ur') {
  if (lang === 'en') {
    if (n >= 1e6) return { value: trim(n / 1e6), unit: 'million' }
    return { value: String(Math.round(n / 1000)), unit: 'thousand' }
  }
  if (n >= 1e7) return { value: trim(n / 1e7), unit: 'crore' }
  return { value: String(Math.round(n / 1e5)), unit: 'lakh' }
}
function trim(x) {
  return x >= 10 ? String(Math.round(x)) : String(Math.round(x * 10) / 10)
}

/**
 * Simple equirectangular projection fitted into a width, with longitude
 * squeezed by cos(mid-latitude) so Pakistan keeps its shape.
 * Returns { project([lon, lat]) → [x, y], width, height }.
 */
export function makeProjection(points, width, pad = 12) {
  const lons = points.map((p) => p[0])
  const lats = points.map((p) => p[1])
  const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)]
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180)
  const scale = (width - 2 * pad) / ((maxLon - minLon) * k)
  const height = Math.round((maxLat - minLat) * scale + 2 * pad)
  const project = ([lon, lat]) => [
    Math.round(((lon - minLon) * k * scale + pad) * 10) / 10,
    Math.round(((maxLat - lat) * scale + pad) * 10) / 10,
  ]
  return { project, width, height }
}
