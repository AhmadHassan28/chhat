// localStorage cache with max-age (CLAUDE.md §2.3).
// 30 min for a single city, 60 min for the 20-city map.
// Every function takes an optional `storage` so tests can pass a fake one,
// and every storage call is wrapped: private mode or a full disk must never
// break the app — we just fetch again.

export const CACHE_PREFIX = 'chhat.cache.'
export const MIN = 60 * 1000
export const TTL_CITY = 30 * MIN
export const TTL_NATIONAL = 60 * MIN

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** Returns { value, savedAt, fresh } or null. Stale entries are still
 *  returned (fresh: false) so offline visits can show "Purana data". */
export function cacheRead(key, maxAgeMs, { now = Date.now(), storage = defaultStorage() } = {}) {
  if (!storage) return null
  try {
    const raw = storage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const { savedAt, value } = JSON.parse(raw)
    if (typeof savedAt !== 'number') return null
    return { value, savedAt, fresh: now - savedAt < maxAgeMs }
  } catch {
    return null
  }
}

export function cacheWrite(key, value, { now = Date.now(), storage = defaultStorage() } = {}) {
  if (!storage) return false
  const payload = JSON.stringify({ savedAt: now, value })
  try {
    storage.setItem(CACHE_PREFIX + key, payload)
    return true
  } catch {
    // Quota exceeded: drop our other cache entries and try once more.
    try {
      cacheClear({ storage })
      storage.setItem(CACHE_PREFIX + key, payload)
      return true
    } catch {
      return false
    }
  }
}

export function cacheClear({ storage = defaultStorage() } = {}) {
  if (!storage) return
  const keys = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k && k.startsWith(CACHE_PREFIX)) keys.push(k)
  }
  keys.forEach((k) => storage.removeItem(k))
}

/** Cache key for a location: 2 decimals ≈ 1 km, plenty for weather. */
export function locationKey(kind, lat, lon) {
  return `${kind}:${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`
}
