// Fun indexes 0–10 (pure). Light, kind humour on top of real numbers
// (CLAUDE.md §3 P1-6). `day` is a normalized daily row; morning hours are
// hourly rows.

const clamp = (x) => Math.min(10, Math.max(0, Math.round(x)))

/** Rain + cool weather = pakora weather. */
export function pakorayIndex(day) {
  if (!day) return 0
  const rain = ((day.rainProbMax ?? 0) / 100) * 6
  const t = day.tMax ?? 30
  const cool = t <= 18 ? 4 : t <= 22 ? 3 : t <= 26 ? 2 : t <= 30 ? 1 : 0
  return clamp(rain + cool)
}

/** How hard it is to leave the razai: cold, damp 7–8 AM = high. */
export function razaiSeNikalnaIndex(morningHours) {
  const rows = (morningHours ?? []).filter((h) => h.temp != null)
  if (rows.length === 0) return 0
  const t = Math.min(...rows.map((h) => h.temp))
  const damp = rows.some((h) => (h.rh ?? 0) >= 90) ? 1 : 0
  return clamp(((20 - t) / 16) * 10 + damp)
}

/** Chai has no bad day (base 5); cold and wet days push it higher. */
export function chaiIndex(day) {
  if (!day) return 5
  const t = day.tMax ?? 30
  const cold = t <= 15 ? 3 : t <= 20 ? 2 : t <= 25 ? 1 : 0
  const wet = (day.rainProbMax ?? 0) >= 40 ? 2 : 0
  return clamp(5 + cold + wet)
}

export const FUN_KEYS = ['pakoray', 'razaiNikalna', 'chai']

/** All three for one date. */
export function funIndexes(hours, day) {
  const morning = hours.filter((h) => h.time.startsWith(day.date) && ['07', '08'].includes(h.time.slice(11, 13)))
  return { pakoray: pakorayIndex(day), razaiNikalna: razaiSeNikalnaIndex(morning), chai: chaiIndex(day) }
}

/**
 * One line a day: a standout (≥ 8) wins; otherwise the three take turns by
 * date so the line changes daily but stays stable within the day.
 * → { key, score, level: 'high' | 'low' }
 */
export function funOfTheDay(indexes, dateISO) {
  const standout = FUN_KEYS.filter((k) => indexes[k] >= 8).sort((a, b) => indexes[b] - indexes[a])[0]
  const dayNo = Math.floor(Date.UTC(...dateISO.split('-').map((x, i) => (i === 1 ? x - 1 : +x))) / 86400000)
  const key = standout ?? FUN_KEYS[dayNo % FUN_KEYS.length]
  const score = indexes[key]
  return { key, score, level: score >= 6 ? 'high' : 'low' }
}
