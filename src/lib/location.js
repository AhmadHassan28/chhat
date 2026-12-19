// Location helpers (pure). The user's location is only ever stored in
// localStorage on their own device (CLAUDE.md §2.4).
import cities from '../data/cities.json'

export const CITIES = cities
export const DEFAULT_CITY = cities.find((c) => c.name === 'Lahore')

/** Great-circle distance in km. */
export function distanceKm(a, b) {
  const R = 6371
  const toRad = (x) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/** Nearest of our 20 cities, with distance. */
export function nearestCity(lat, lon, list = cities) {
  let best = null
  for (const c of list) {
    const d = distanceKm({ lat, lon }, c)
    if (!best || d < best.distanceKm) best = { city: c, distanceKm: d }
  }
  return best
}

/** Turn GPS coordinates into a friendly location: within 40 km of a known
 *  city we use its name, otherwise "Meri location". */
export function locationFromCoords(lat, lon) {
  const near = nearestCity(lat, lon)
  const name = near && near.distanceKm <= 40 ? near.city.name : null
  return { name: name ?? 'Meri location', lat: Number(lat.toFixed(4)), lon: Number(lon.toFixed(4)), source: 'gps' }
}

/** Validate a stored location so a corrupted localStorage value can't crash us. */
export function isValidLocation(loc) {
  return (
    !!loc &&
    typeof loc.name === 'string' &&
    Number.isFinite(loc.lat) && Math.abs(loc.lat) <= 90 &&
    Number.isFinite(loc.lon) && Math.abs(loc.lon) <= 180
  )
}
